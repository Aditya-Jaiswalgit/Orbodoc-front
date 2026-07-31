import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { API_ROOT } from "@/config/api";
import { toast } from "@/hooks/use-toast";
import { CreditCard, ShieldCheck } from "lucide-react";
import { AuthFonts } from "@/components/auth/AuthFonts";
import { RegistrationLeftPanel } from "@/components/auth/RegistrationLeftPanel";
import { AppStartupLoader } from "@/components/loading/BrandedLoaders";
import { useAuth } from "@/contexts/AuthContext";
import { getDashboardPathByRole } from "@/features/navigation/roleNavigation";
import { getRoleFromSession } from "@/utils/authSession";

const loadRazorpayScript = () =>
  new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const existing = document.querySelector('script[data-razorpay="true"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(true), { once: true });
      existing.addEventListener("error", () => reject(new Error("Failed to load Razorpay")), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.dataset.razorpay = "true";
    script.onload = () => resolve(true);
    script.onerror = () => reject(new Error("Failed to load Razorpay"));
    document.body.appendChild(script);
  });

export default function PaymentRegistration() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { loginStaff } = useAuth();
  const clinicId = searchParams.get("clinic_id");
  const planId = searchParams.get("plan_id");
  const billingCycle = searchParams.get("billing_cycle") || "monthly";
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [paymentConfig, setPaymentConfig] = useState(null);
  const freePlanContinuationStarted = useRef(false);

  useEffect(() => {
    const bootstrap = async () => {
      if (!clinicId || !planId) {
        setError("Missing clinic_id or plan_id. Please start again.");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_ROOT}/subscriptions/create-order`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            clinic_id: Number(clinicId),
            plan_id: Number(planId),
            billing_cycle: billingCycle,
          }),
        });
        const result = await response.json();
        if (!response.ok || !result?.success) {
          throw new Error(result?.message || "Failed to prepare payment");
        }
        setPaymentConfig(result.data || null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to prepare payment");
      } finally {
        setLoading(false);
      }
    };

    void bootstrap();
  }, [billingCycle, clinicId, planId]);

  const amountLabel = useMemo(() => {
    if (!paymentConfig) return "0";
    const amount =
      typeof paymentConfig.display_amount === "number"
        ? paymentConfig.display_amount
        : Number(paymentConfig.amount || 0) / 100;
    return amount.toFixed(2);
  }, [paymentConfig]);

  const completeSavedAdminRegistration = async () => {
    try {
      const raw = sessionStorage.getItem("registration_admin_prefill");
      if (!raw) return false;

      const prefill = JSON.parse(raw);
      if (
        String(prefill?.clinic_id || "") !== String(clinicId || "") ||
        String(prefill?.plan_id || "") !== String(planId || "")
      ) {
        return false;
      }

      const response = await fetch(`${API_ROOT}/register/admin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clinic_id: Number(clinicId),
          plan_id: Number(planId),
          billing_cycle: billingCycle,
          full_name: prefill.full_name,
          email: prefill.email,
          phone: prefill.phone,
          password: prefill.password,
          role: prefill.role,
          is_doctor: prefill.is_doctor,
          specialization: prefill.specialization,
          qualification: prefill.qualification,
          registration_number: prefill.registration_number,
          experience_years: prefill.experience_years,
          department: prefill.department,
          consultation_fee: prefill.consultation_fee,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Admin registration failed");
      }

      sessionStorage.removeItem("registration_admin_prefill");
      await loginStaff(prefill.email, prefill.password);
      toast({
        title: "Registration complete",
        description: "Your account is ready. Opening dashboard.",
      });
      navigate(getDashboardPathByRole(getRoleFromSession()), { replace: true });
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Admin registration failed");
      return false;
    }
  };

  const goToAdmin = (paymentRef = "") => {
    const search = new URLSearchParams({
      clinic_id: String(clinicId),
      plan_id: String(planId),
      billing_cycle: billingCycle,
    });
    if (paymentRef) search.set("payment_ref", paymentRef);
    navigate(`/register/admin?${search.toString()}`);
  };

  const handleCancelPayment = () => {
    sessionStorage.removeItem("registration_admin_prefill");
    navigate("/", { replace: true });
  };

  const handleFreeContinue = async () => {
    setSubmitting(true);
    setError("");
    try {
      const autoCompleted = await completeSavedAdminRegistration();
      if (autoCompleted) return;
      goToAdmin();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to activate free plan");
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (
      loading ||
      !paymentConfig ||
      Number(paymentConfig.amount || 0) > 0 ||
      freePlanContinuationStarted.current
    ) {
      return;
    }

    freePlanContinuationStarted.current = true;
    void handleFreeContinue();
  }, [loading, paymentConfig]);

  const handlePayment = async () => {
    if (!paymentConfig) return;

    setSubmitting(true);
    setError("");
    try {
      await loadRazorpayScript();

      const razorpay = new window.Razorpay({
        key: paymentConfig.key_id || import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: paymentConfig.amount,
        currency: paymentConfig.currency || "INR",
        name: "OrboDoc Clinic Management",
        description: `${paymentConfig.plan_name || "Clinic"} plan subscription`,
        order_id: paymentConfig.order_id,
        theme: { color: "#0f766e" },
        handler: async (response) => {
          try {
            const verifyResponse = await fetch(`${API_ROOT}/subscriptions/verify-payment`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                clinic_id: Number(clinicId),
                plan_id: Number(planId),
                billing_cycle: billingCycle,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });

            const verifyResult = await verifyResponse.json();
            if (!verifyResponse.ok || !verifyResult?.success) {
              throw new Error(verifyResult?.message || "Payment verification failed");
            }

            toast({ title: "Payment successful", description: "Continue to admin registration." });
            const autoCompleted = await completeSavedAdminRegistration();
            if (autoCompleted) return;
            goToAdmin(response.razorpay_payment_id);
          } catch (err) {
            setError(err instanceof Error ? err.message : "Payment verification failed");
          } finally {
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
          },
        },
      });

      razorpay.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start payment");
      setSubmitting(false);
    }
  };

  const isFreePlanRedirect = Boolean(
    paymentConfig && Number(paymentConfig.amount || 0) <= 0,
  );

  if (loading || isFreePlanRedirect) {
    return (
      <AppStartupLoader
        message={
          isFreePlanRedirect
            ? "Setting up your account and opening dashboard..."
            : "Checking selected plan..."
        }
      />
    );
  }

  return (
    <>
      <AuthFonts />
      <div className="grid min-h-screen items-stretch bg-slate-50 lg:grid-cols-[1fr_0.92fr]">
        <RegistrationLeftPanel
          portalLabel="Plan Payment"
          title="Secure your"
          accent="subscription."
          subtitle="Attach your selected plan to the newly created clinic before creating the administrator account."
          features={[
            { text: "Payment is linked directly to your registered clinic.", icon: <CreditCard className="h-4 w-4" /> },
            { text: "Only verified subscriptions can continue to admin setup.", icon: <ShieldCheck className="h-4 w-4" /> },
          ]}
          footer="Clinic profile and subscription stay connected throughout onboarding."
        />
        <div className="flex items-start bg-slate-50 px-4 py-5 sm:px-6 lg:px-10 lg:py-6">
          <div className="mx-auto w-full max-w-2xl rounded-[28px] border border-white/70 bg-white p-6 shadow-[0_30px_80px_-30px_rgba(15,23,42,0.25)]">
            <div className="mb-5">
              <p className="text-xs font-medium text-teal-600">Progress</p>
              <p className="text-sm text-slate-700">[Plan ✓] → [Clinic ✓] → [Payment] → [Admin] → [Login]</p>
            </div>
            <h1 className="text-2xl font-bold">Complete Subscription</h1>
            <p className="mt-1 text-sm text-slate-600">Step 3 of 5</p>
            {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}

            {loading ? (
              <p className="mt-6 text-sm text-slate-600">Preparing your payment session...</p>
            ) : paymentConfig ? (
              <div className="mt-6 space-y-5">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-slate-500">Clinic ID</p>
                      <p className="mt-1 text-lg font-semibold text-slate-900">{clinicId}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-slate-500">Billing Cycle</p>
                      <p className="mt-1 text-lg font-semibold capitalize text-slate-900">{billingCycle}</p>
                    </div>
                  </div>
                  <div className="mt-5">
                    <p className="text-sm font-medium text-slate-500">Amount</p>
                    <p className="mt-1 text-3xl font-bold text-slate-900">₹{amountLabel}</p>
                  </div>
                </div>

                <div className="space-y-3">
                    <button
                      type="button"
                      onClick={() => void handlePayment()}
                      disabled={submitting}
                      className="w-full rounded-lg bg-teal-600 px-3 py-2.5 text-white disabled:opacity-60"
                    >
                      {submitting ? "Opening payment..." : `Pay ₹${amountLabel}`}
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelPayment}
                      disabled={submitting}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-slate-700 disabled:opacity-60"
                    >
                      Cancel Payment
                    </button>
                </div>
              </div>
            ) : (
              <p className="mt-6 text-sm text-slate-600">Payment configuration not available.</p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
