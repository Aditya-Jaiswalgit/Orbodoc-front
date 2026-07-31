import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { API_ROOT } from "@/config/api";
import { toast } from "@/hooks/use-toast";
import { isTenDigitPhone, TEN_DIGIT_PHONE_MESSAGE } from "@/utils/phoneValidation";
import { ShieldCheck, UserCog } from "lucide-react";
import { AuthFonts } from "@/components/auth/AuthFonts";
import { RegistrationLeftPanel } from "@/components/auth/RegistrationLeftPanel";
import { useAuth } from "@/contexts/AuthContext";
import { getDashboardPathByRole } from "@/features/navigation/roleNavigation";
import { getRoleFromSession } from "@/utils/authSession";

function getPasswordStrength(password) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  if (score <= 2) return { label: "Weak", color: "bg-red-500", value: score };
  if (score <= 4) return { label: "Medium", color: "bg-yellow-500", value: score };
  return { label: "Strong", color: "bg-green-500", value: score };
}

export default function AdminRegister() {
  const [searchParams] = useSearchParams();
  const clinicId = searchParams.get("clinic_id");
  const planId = searchParams.get("plan_id");
  const billingCycle = searchParams.get("billing_cycle") || "monthly";
  const navigate = useNavigate();
  const { loginStaff } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
    confirm_password: "",
  });

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("registration_admin_prefill");
      if (!raw) return;
      const prefill = JSON.parse(raw);
      if (
        String(prefill?.clinic_id || "") === String(clinicId || "") &&
        String(prefill?.plan_id || "") === String(planId || "")
      ) {
        setForm({
          full_name: String(prefill?.full_name || ""),
          email: String(prefill?.email || ""),
          phone: String(prefill?.phone || ""),
          password: String(prefill?.password || ""),
          confirm_password: String(prefill?.confirm_password || ""),
        });
      }
    } catch {
      return;
    }
  }, [clinicId, planId]);

  const strength = useMemo(() => getPasswordStrength(form.password), [form.password]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!clinicId || !planId) {
      setError("Missing clinic_id or plan_id. Please start again.");
      return;
    }
    if (form.password !== form.confirm_password) {
      setError("Password and confirm password do not match.");
      return;
    }
    if (!isTenDigitPhone(form.phone)) {
      setError(TEN_DIGIT_PHONE_MESSAGE);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_ROOT}/register/admin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clinic_id: Number(clinicId),
          plan_id: Number(planId),
          billing_cycle: billingCycle,
          full_name: form.full_name,
          email: form.email,
          phone: form.phone,
          password: form.password,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result?.message || "Admin registration failed");

      sessionStorage.removeItem("registration_admin_prefill");
      await loginStaff(form.email, form.password);
      toast({ title: "Success", description: "Registration complete. Opening dashboard." });
      navigate(getDashboardPathByRole(getRoleFromSession()), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Admin registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
    <AuthFonts />
    <div className="grid min-h-screen items-stretch bg-slate-50 lg:grid-cols-[1fr_0.92fr]">
      <RegistrationLeftPanel
        portalLabel="Admin Onboarding"
        title="Create your clinic"
        accent="administrator."
        subtitle="Set up the primary administrator who will securely manage staff, permissions, and daily clinic operations."
        features={[
          { text: "Create the clinic's primary management account.", icon: <UserCog className="h-4 w-4" /> },
          { text: "Start with secure access to roles and operations.", icon: <ShieldCheck className="h-4 w-4" /> },
        ]}
        footer="Complete this final onboarding step to access your clinic management dashboard."
      />
      <div className="flex items-start bg-slate-50 px-4 py-5 sm:px-6 lg:px-10 lg:py-6">
      <div className="mx-auto w-full max-w-2xl rounded-[28px] border border-white/70 bg-white p-6 shadow-[0_30px_80px_-30px_rgba(15,23,42,0.25)]">
        <div className="mb-5">
          <p className="text-xs font-medium text-teal-600">Progress</p>
          <p className="text-sm text-slate-700">[Plan ✓] → [Clinic ✓] → [Admin ✓] → [Login]</p>
        </div>
        <h1 className="text-2xl font-bold">Register Admin</h1>
        <p className="mt-1 text-sm text-slate-600">Step 3 of 4</p>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <input className="w-full rounded-lg border p-2.5" placeholder="Full Name" value={form.full_name} onChange={(e) => setForm((s) => ({ ...s, full_name: e.target.value }))} required />
          <input className="w-full rounded-lg border p-2.5" type="email" placeholder="Email" value={form.email} onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))} required />
          <input className="w-full rounded-lg border p-2.5" placeholder="Phone" value={form.phone} onChange={(e) => setForm((s) => ({ ...s, phone: e.target.value }))} required />
          <div>
            <input className="w-full rounded-lg border p-2.5" type="password" placeholder="Password" value={form.password} onChange={(e) => setForm((s) => ({ ...s, password: e.target.value }))} required />
            <div className="mt-2 h-2 w-full rounded bg-slate-200">
              <div className={`h-2 rounded ${strength.color}`} style={{ width: `${(strength.value / 5) * 100}%` }} />
            </div>
            <p className="mt-1 text-xs text-slate-600">Strength: {strength.label}</p>
          </div>
          <input className="w-full rounded-lg border p-2.5" type="password" placeholder="Confirm Password" value={form.confirm_password} onChange={(e) => setForm((s) => ({ ...s, confirm_password: e.target.value }))} required />
          <button type="submit" disabled={loading} className="w-full rounded-lg bg-teal-600 px-3 py-2.5 text-white disabled:opacity-60">
            {loading ? "Registering..." : "Complete Registration"}
          </button>
        </form>
      </div>
      </div>
    </div>
    </>
  );
}
