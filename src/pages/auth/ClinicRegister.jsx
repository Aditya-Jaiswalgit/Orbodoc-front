import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { API_ROOT } from "@/config/api";
import { isTenDigitPhone, TEN_DIGIT_PHONE_MESSAGE } from "@/utils/phoneValidation";
import { FACILITY_CATEGORIES } from "@/utils/facilityHelper";
import { fetchFacilityCategories } from "@/services/api/auth/signupService";
import { Building2, Hospital, ShieldCheck } from "lucide-react";
import { AuthFonts } from "@/components/auth/AuthFonts";
import { RegistrationLeftPanel } from "@/components/auth/RegistrationLeftPanel";

export default function ClinicRegister() {
  const [searchParams] = useSearchParams();
  const planId = searchParams.get("plan_id");
  const billingCycle = searchParams.get("billing_cycle") || "monthly";
  const initialEntityType =
    String(searchParams.get("entity_type") || "clinic").toLowerCase() === "hospital"
      ? "hospital"
      : "clinic";
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [selectedStateId, setSelectedStateId] = useState("");
  const [statesLoading, setStatesLoading] = useState(false);
  const [citiesLoading, setCitiesLoading] = useState(false);
  const [entityType, setEntityType] = useState(initialEntityType);
  const [form, setForm] = useState({
    clinic_name: "",
    clinic_phone: "",
    clinic_address: "",
    city: "",
    state: "",
    clinic_type: initialEntityType === "hospital" ? "General Hospital" : "General",
    registration_number: "",
    accreditation_number: "",
    bed_capacity: "",
  });

  const isHospital = entityType === "hospital";
  const facilityLabel = isHospital ? "Hospital" : "Clinic";
  const [categoryOptions, setCategoryOptions] = useState(
    isHospital ? [...FACILITY_CATEGORIES.hospital] : [...FACILITY_CATEGORIES.clinic],
  );

  useEffect(() => {
    let active = true;
    const fallback = isHospital
      ? [...FACILITY_CATEGORIES.hospital]
      : [...FACILITY_CATEGORIES.clinic];
    setCategoryOptions(fallback);
    fetchFacilityCategories(entityType)
      .then((rows) => {
        if (!active) return;
        const names = rows.map((item) => String(item?.name || "").trim()).filter(Boolean);
        if (names.length > 0) setCategoryOptions(names);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [entityType, isHospital]);

  const handleEntityTypeChange = (nextType) => {
    setEntityType(nextType);
    setForm((s) => ({
      ...s,
      clinic_type: nextType === "hospital" ? "General Hospital" : "General",
      ...(nextType === "clinic"
        ? { registration_number: "", accreditation_number: "", bed_capacity: "" }
        : {}),
    }));
  };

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
        body: JSON.stringify({
          plan_id: Number(planId),
          entity_type: entityType,
          facility_category: form.clinic_type,
          ...form,
          bed_capacity: isHospital && form.bed_capacity ? Number(form.bed_capacity) : 0,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result?.message || `${facilityLabel} registration failed`);
      }

      const selectedPrice = Number(
        billingCycle === "yearly" ? result?.prices?.yearly : result?.prices?.monthly,
      );
      const nextStep =
        result?.requires_payment === false || selectedPrice === 0
          ? "admin"
          : "payment";
      navigate(
        `/register/${nextStep}?clinic_id=${result.clinic_id}&plan_id=${result.plan_id}&billing_cycle=${billingCycle}&entity_type=${entityType}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : `${facilityLabel} registration failed`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AuthFonts />
      <div className="grid min-h-screen items-stretch bg-slate-50 lg:grid-cols-[1fr_0.92fr]">
        <RegistrationLeftPanel
          portalLabel={isHospital ? "Hospital Onboarding" : "Clinic Onboarding"}
          title="Register your"
          accent={isHospital ? "hospital." : "clinic."}
          subtitle={
            isHospital
              ? "Set up your hospital workspace with branches, departments, OPD, IPD, diagnostics, and unified billing."
              : "Set up your clinic workspace and prepare a secure foundation for your complete healthcare operations."
          }
          features={[
            {
              text: isHospital
                ? "Create your hospital profile with registration, accreditation, and bed capacity."
                : "Create your clinic profile with essential business details.",
              icon: isHospital ? <Hospital className="h-4 w-4" /> : <Building2 className="h-4 w-4" />,
            },
            {
              text: "Continue securely to administrator account setup.",
              icon: <ShieldCheck className="h-4 w-4" />,
            },
          ]}
          footer={`Your selected plan, ${facilityLabel.toLowerCase()} profile, and administrator account stay connected throughout onboarding.`}
        />
        <div className="flex items-start bg-slate-50 px-4 py-5 sm:px-6 lg:px-10 lg:py-6">
          <div className="mx-auto w-full max-w-2xl rounded-[28px] border border-white/70 bg-white p-6 shadow-[0_30px_80px_-30px_rgba(15,23,42,0.25)]">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-teal-600">Progress</p>
                <p className="text-sm text-slate-700">
                  [Plan ✓] → [{facilityLabel} ✓] → [Admin] → [Login]
                </p>
              </div>
              <div className="inline-flex rounded-full border border-slate-200 bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => handleEntityTypeChange("clinic")}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    !isHospital ? "bg-teal-600 text-white" : "text-slate-600"
                  }`}
                >
                  Clinic
                </button>
                <button
                  type="button"
                  onClick={() => handleEntityTypeChange("hospital")}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    isHospital ? "bg-indigo-600 text-white" : "text-slate-600"
                  }`}
                >
                  Hospital
                </button>
              </div>
            </div>
            <h1 className="text-2xl font-bold">Register {facilityLabel}</h1>
            <p className="mt-1 text-sm text-slate-600">Step 2 of 4</p>
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
              <input
                className="w-full rounded-lg border p-2.5"
                placeholder={`${facilityLabel} Name`}
                value={form.clinic_name}
                onChange={(e) => setForm((s) => ({ ...s, clinic_name: e.target.value }))}
                required
              />
              <input
                className="w-full rounded-lg border p-2.5"
                placeholder="Phone"
                value={form.clinic_phone}
                onChange={(e) => setForm((s) => ({ ...s, clinic_phone: e.target.value }))}
                required
              />
              <input
                className="w-full rounded-lg border p-2.5"
                placeholder="Address"
                value={form.clinic_address}
                onChange={(e) => setForm((s) => ({ ...s, clinic_address: e.target.value }))}
                required
              />
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <select
                  className="w-full rounded-lg border p-2.5"
                  value={selectedStateId}
                  onChange={(e) => handleStateChange(e.target.value)}
                  required
                >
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
              <select
                className="w-full rounded-lg border p-2.5"
                value={form.clinic_type}
                onChange={(e) => setForm((s) => ({ ...s, clinic_type: e.target.value }))}
              >
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              {isHospital ? (
                <div className="grid grid-cols-1 gap-3 rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5 md:grid-cols-3">
                  <input
                    className="w-full rounded-lg border bg-white p-2.5 text-sm"
                    placeholder="Registration No."
                    value={form.registration_number}
                    onChange={(e) => setForm((s) => ({ ...s, registration_number: e.target.value }))}
                  />
                  <input
                    className="w-full rounded-lg border bg-white p-2.5 text-sm"
                    placeholder="NABH / Accreditation No."
                    value={form.accreditation_number}
                    onChange={(e) => setForm((s) => ({ ...s, accreditation_number: e.target.value }))}
                  />
                  <input
                    type="number"
                    min="0"
                    className="w-full rounded-lg border bg-white p-2.5 text-sm"
                    placeholder="Total Beds"
                    value={form.bed_capacity}
                    onChange={(e) => setForm((s) => ({ ...s, bed_capacity: e.target.value }))}
                  />
                </div>
              ) : null}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-teal-600 px-3 py-2.5 font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
              >
                {loading ? "Registering..." : "Continue to Admin Registration"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
