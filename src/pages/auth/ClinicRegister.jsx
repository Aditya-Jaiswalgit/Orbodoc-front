import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { API_ROOT } from "@/config/api";
import { isTenDigitPhone, TEN_DIGIT_PHONE_MESSAGE } from "@/utils/phoneValidation";
import { Building2, ShieldCheck } from "lucide-react";
import { AuthFonts } from "@/components/auth/AuthFonts";
import { RegistrationLeftPanel } from "@/components/auth/RegistrationLeftPanel";

export default function ClinicRegister() {
  const [searchParams] = useSearchParams();
  const planId = searchParams.get("plan_id");
  const billingCycle = searchParams.get("billing_cycle") || "monthly";
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [selectedStateId, setSelectedStateId] = useState("");
  const [statesLoading, setStatesLoading] = useState(false);
  const [citiesLoading, setCitiesLoading] = useState(false);
  const [form, setForm] = useState({
    clinic_name: "",
    clinic_phone: "",
    clinic_address: "",
    city: "",
    state: "",
    clinic_type: "General",
  });

  useEffect(() => {
    let mounted = true;

    const loadStates = async () => {
      setStatesLoading(true);
      try {
        const response = await fetch(`${API_ROOT}/location/states`);
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(result?.message || "Failed to load states");
        }
        if (mounted) setStates(Array.isArray(result?.data) ? result.data : []);
      } catch (err) {
        console.error("Error loading states:", err);
        if (mounted) setStates([]);
      } finally {
        if (mounted) setStatesLoading(false);
      }
    };

    loadStates();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    if (!selectedStateId) {
      setCities([]);
      return () => {
        mounted = false;
      };
    }

    const loadCities = async () => {
      setCitiesLoading(true);
      try {
        const response = await fetch(
          `${API_ROOT}/location/cities/${encodeURIComponent(selectedStateId)}`,
        );
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(result?.message || "Failed to load cities");
        }
        if (mounted) setCities(Array.isArray(result?.data) ? result.data : []);
      } catch (err) {
        console.error("Error loading cities:", err);
        if (mounted) setCities([]);
      } finally {
        if (mounted) setCitiesLoading(false);
      }
    };

    loadCities();
    return () => {
      mounted = false;
    };
  }, [selectedStateId]);

  const handleStateChange = (stateId) => {
    const selectedState = states.find((state) => String(state.id) === stateId);
    setSelectedStateId(stateId);
    setCities([]);
    setForm((s) => ({
      ...s,
      state: selectedState?.state_name || "",
      city: "",
    }));
  };

  const handleCityChange = (cityId) => {
    const selectedCity = cities.find((city) => String(city.id) === cityId);
    setForm((s) => ({ ...s, city: selectedCity?.city_name || "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!planId) {
      setError("Missing plan_id. Please select a plan first.");
      return;
    }
    if (!isTenDigitPhone(form.clinic_phone)) {
      setError(TEN_DIGIT_PHONE_MESSAGE);
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(`${API_ROOT}/register/clinic`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan_id: Number(planId), ...form }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result?.message || "Clinic registration failed");
      }

      const selectedPrice = Number(
        billingCycle === "yearly" ? result?.prices?.yearly : result?.prices?.monthly,
      );
      const nextStep =
        result?.requires_payment === false || selectedPrice === 0
          ? "admin"
          : "payment";
      navigate(
        `/register/${nextStep}?clinic_id=${result.clinic_id}&plan_id=${result.plan_id}&billing_cycle=${billingCycle}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Clinic registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
    <AuthFonts />
    <div className="grid min-h-screen items-stretch bg-slate-50 lg:grid-cols-[1fr_0.92fr]">
      <RegistrationLeftPanel
        portalLabel="Clinic Onboarding"
        title="Register your"
        accent="clinic."
        subtitle="Set up your clinic workspace and prepare a secure foundation for your complete healthcare operations."
        features={[
          { text: "Create your clinic profile with essential business details.", icon: <Building2 className="h-4 w-4" /> },
          { text: "Continue securely to administrator account setup.", icon: <ShieldCheck className="h-4 w-4" /> },
        ]}
        footer="Your selected plan, clinic profile, and administrator account stay connected throughout onboarding."
      />
      <div className="flex items-start bg-slate-50 px-4 py-5 sm:px-6 lg:px-10 lg:py-6">
      <div className="mx-auto w-full max-w-2xl rounded-[28px] border border-white/70 bg-white p-6 shadow-[0_30px_80px_-30px_rgba(15,23,42,0.25)]">
        <div className="mb-5">
          <p className="text-xs font-medium text-teal-600">Progress</p>
          <p className="text-sm text-slate-700">[Plan ✓] → [Clinic ✓] → [Admin] → [Login]</p>
        </div>
        <h1 className="text-2xl font-bold">Register Clinic</h1>
        <p className="mt-1 text-sm text-slate-600">Step 2 of 4</p>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <input className="w-full rounded-lg border p-2.5" placeholder="Clinic Name" value={form.clinic_name} onChange={(e) => setForm((s) => ({ ...s, clinic_name: e.target.value }))} required />
          <input className="w-full rounded-lg border p-2.5" placeholder="Phone" value={form.clinic_phone} onChange={(e) => setForm((s) => ({ ...s, clinic_phone: e.target.value }))} required />
          <input className="w-full rounded-lg border p-2.5" placeholder="Address" value={form.clinic_address} onChange={(e) => setForm((s) => ({ ...s, clinic_address: e.target.value }))} required />
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <select className="w-full rounded-lg border p-2.5" value={selectedStateId} onChange={(e) => handleStateChange(e.target.value)} required>
              <option value="">{statesLoading ? "Loading states..." : "Select state / UT"}</option>
              {states.map((state) => (
                <option key={state.id} value={String(state.id)}>
                  {state.state_name}
                </option>
              ))}
            </select>
            <select
              className="w-full rounded-lg border p-2.5 disabled:bg-slate-100"
              value={cities.find((city) => city.city_name === form.city)?.id || ""}
              onChange={(e) => handleCityChange(e.target.value)}
              disabled={!selectedStateId || citiesLoading}
              required
            >
              <option value="">
                {!selectedStateId
                  ? "Select state first"
                  : citiesLoading
                    ? "Loading cities..."
                    : "Select city"}
              </option>
              {cities.map((city) => (
                <option key={city.id} value={String(city.id)}>
                  {city.city_name}
                </option>
              ))}
            </select>
          </div>
          <input className="w-full rounded-lg border p-2.5" placeholder="Clinic Type" value={form.clinic_type} onChange={(e) => setForm((s) => ({ ...s, clinic_type: e.target.value }))} />
          <button type="submit" disabled={loading} className="w-full rounded-lg bg-teal-600 px-3 py-2.5 text-white disabled:opacity-60">
            {loading ? "Registering..." : "Continue to Admin Registration"}
          </button>
        </form>
      </div>
      </div>
    </div>
    </>
  );
}
