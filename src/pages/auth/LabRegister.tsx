import { useEffect, useState } from "react";
import { BadgeCheck, FlaskConical, Loader2, MapPin, ShieldCheck } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { AuthFonts } from "@/components/auth/AuthFonts";
import { AuthLeftPanel } from "@/components/auth/AuthLeftPanel";
import { RegistrationBrandLogo } from "@/components/auth/RegistrationBrandLogo";
import { SearchableDropdown } from "@/components/landing/doctorSearch";
import { AnimatedHomeLink } from "@/components/auth/AnimatedHomeLink";
import { useAuth } from "@/contexts/AuthContext";
import { API_ROOT } from "@/config/api";
import {
  isTenDigitPhone,
  normalizePhoneInput,
  TEN_DIGIT_PHONE_MESSAGE,
} from "@/utils/phoneValidation";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type IndiaState = {
  id: number;
  state_name: string;
  state_code: string;
};

type IndiaCity = {
  id: number;
  city_name: string;
};

type LabRegisterErrors = Partial<Record<keyof typeof initialForm, string>>;

const initialForm = {
  lab_name: "",
  owner_name: "",
  lab_mobile_number: "",
  email: "",
  password: "",
  confirm_password: "",
  license_number: "",
  address: "",
  state: "",
  city: "",
};

const labFeatures = [
  { text: "Onboard your lab quickly with a simple verified registration flow.", icon: <ShieldCheck className="h-4 w-4" /> },
  { text: "Start with core business and contact details only.", icon: <FlaskConical className="h-4 w-4" /> },
];

function getRoleRedirect(role: string | null | undefined) {
  const normalized = String(role || "").toLowerCase();
  if (normalized === "super_admin") return "/super-admin/dashboard";
  if (normalized === "clinic_admin") return "/dashboard";
  if (normalized === "doctor") return "/doctor/dashboard";
  if (normalized === "receptionist") return "/receptionist/dashboard";
  if (normalized === "pharmacist") return "/pharmacist/dashboard";
  if (normalized === "lab_technician") return "/lab/dashboard";
  if (normalized === "accountant") return "/accountant/dashboard";
  return "/dashboard";
}

export default function LabRegister() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState(initialForm);
  const [indiaStates, setIndiaStates] = useState<IndiaState[]>([]);
  const [indiaCities, setIndiaCities] = useState<IndiaCity[]>([]);
  const [selectedStateId, setSelectedStateId] = useState("");
  const [locationsLoading, setLocationsLoading] = useState(true);
  const [citiesLoading, setCitiesLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<LabRegisterErrors>({});
  const [successMessage, setSuccessMessage] = useState("");
  const [homeCollectionAvailable, setHomeCollectionAvailable] = useState(false);

  const getFieldError = (
    field: keyof typeof initialForm,
    value: string,
    nextForm: typeof initialForm,
  ) => {
    const trimmedValue = value.trim();

    if (!trimmedValue) {
      return "This field is required.";
    }

    if (field === "email" && !emailRegex.test(trimmedValue)) {
      return "Please enter a valid email address.";
    }

    if (field === "lab_mobile_number" && !isTenDigitPhone(value)) {
      return TEN_DIGIT_PHONE_MESSAGE;
    }

    if (field === "password" && value.length < 8) {
      return "Password must be at least 8 characters long.";
    }

    if (field === "confirm_password" && value !== nextForm.password) {
      return "Password and confirm password do not match.";
    }

    return "";
  };

  useEffect(() => {
    if (!successMessage) return;
    const timer = window.setTimeout(() => setSuccessMessage(""), 5000);
    return () => window.clearTimeout(timer);
  }, [successMessage]);

  useEffect(() => {
    let isMounted = true;

    const loadStates = async () => {
      setLocationsLoading(true);
      try {
        const response = await fetch(`${API_ROOT}/location/states`);
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(result?.message || "Failed to load states");
        }
        if (isMounted) {
          setIndiaStates(Array.isArray(result?.data) ? result.data : []);
        }
      } catch (loadError) {
        if (isMounted) {
          setError(loadError instanceof Error ? loadError.message : "Failed to load states");
        }
      } finally {
        if (isMounted) {
          setLocationsLoading(false);
        }
      }
    };

    loadStates();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedStateId) {
      setIndiaCities([]);
      return;
    }

    let isMounted = true;

    const loadCities = async () => {
      setCitiesLoading(true);
      try {
        const response = await fetch(`${API_ROOT}/location/cities/${selectedStateId}`);
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(result?.message || "Failed to load cities");
        }
        if (isMounted) {
          setIndiaCities(Array.isArray(result?.data) ? result.data : []);
        }
      } catch (loadError) {
        if (isMounted) {
          setError(loadError instanceof Error ? loadError.message : "Failed to load cities");
        }
      } finally {
        if (isMounted) {
          setCitiesLoading(false);
        }
      }
    };

    loadCities();

    return () => {
      isMounted = false;
    };
  }, [selectedStateId]);

  const handleChange = (field: keyof typeof initialForm, value: string) => {
    setForm((current) => {
      const nextForm = { ...current, [field]: value };

      setFieldErrors((previous) => {
        const nextErrors = {
          ...previous,
          [field]: getFieldError(field, value, nextForm),
        };

        if (field === "password" || field === "confirm_password") {
          nextErrors.password = getFieldError("password", nextForm.password, nextForm);
          nextErrors.confirm_password = getFieldError("confirm_password", nextForm.confirm_password, nextForm);
        }

        return nextErrors;
      });

      setError("");
      return nextForm;
    });
  };

  const handleStateChange = (stateId: string) => {
    const selectedState = indiaStates.find((state) => String(state.id) === stateId);
    setSelectedStateId(stateId);
    setIndiaCities([]);
    setFieldErrors((current) => ({ ...current, state: stateId ? "" : "This field is required.", city: "" }));
    setError("");
    setForm((current) => ({
      ...current,
      state: selectedState?.state_name || "",
      city: "",
    }));
  };

  const handleCityChange = (cityId: string) => {
    const selectedCity = indiaCities.find((city) => String(city.id) === cityId);
    setFieldErrors((current) => ({ ...current, city: cityId ? "" : "This field is required." }));
    setError("");
    setForm((current) => ({
      ...current,
      city: selectedCity?.city_name || "",
    }));
  };

  const validateForm = () => {
    const requiredFields = [
      "lab_name",
      "owner_name",
      "lab_mobile_number",
      "email",
      "password",
      "confirm_password",
      "license_number",
      "address",
      "state",
      "city",
    ] as const;
    const nextErrors: LabRegisterErrors = {};

    requiredFields.forEach((field) => {
      if (!form[field].trim()) {
        nextErrors[field] = "This field is required.";
      }
    });

    if (form.email.trim() && !emailRegex.test(form.email.trim())) {
      nextErrors.email = "Please enter a valid email address.";
    }
    if (form.password && form.password.length < 8) {
      nextErrors.password = "Password must be at least 8 characters long.";
    }
    if (form.confirm_password && form.password !== form.confirm_password) {
      nextErrors.confirm_password = "Password and confirm password do not match.";
    }
    if (form.lab_mobile_number && !isTenDigitPhone(form.lab_mobile_number)) {
      nextErrors.lab_mobile_number = TEN_DIGIT_PHONE_MESSAGE;
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccessMessage("");

    const isValid = validateForm();
    if (!isValid) {
      return;
    }

    setLoading(true);

    try {
      const payload = new FormData();
      payload.append("lab_name", form.lab_name.trim());
      payload.append("owner_name", form.owner_name.trim());
      payload.append("lab_mobile_number", form.lab_mobile_number.trim());
      payload.append("email", form.email.trim());
      payload.append("password", form.password);
      payload.append("license_number", form.license_number.trim());
      payload.append("address", form.address.trim());
      payload.append("state", form.state.trim());
      payload.append("city", form.city.trim());
      payload.append("home_collection_available", homeCollectionAvailable ? "1" : "0");

      const response = await fetch(`${API_ROOT}/doctors/register-lab`, {
        method: "POST",
        body: payload,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result?.message || "Lab registration failed");
      }

      setSuccessMessage("Registration successful. Signing you in...");

      const loginResponse = await fetch(`${API_ROOT}/auth/staff/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.email.trim(),
          password: form.password,
        }),
      });
      const loginResult = await loginResponse.json().catch(() => ({}));

      if (!loginResponse.ok) {
        throw new Error(loginResult?.message || loginResult?.error || "Lab registered, but auto-login failed");
      }

      login(loginResult?.data || loginResult);
      setForm(initialForm);
      setFieldErrors({});
      setSelectedStateId("");
      setIndiaCities([]);
      setHomeCollectionAvailable(false);
      navigate(getRoleRedirect(loginResult?.data?.user?.role || loginResult?.data?.user?.roleName || loginResult?.user?.role), { replace: true });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Lab registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AuthFonts />
      <div className="grid items-stretch bg-[#f8fafb] lg:grid-cols-[1fr_0.92fr]">
        <AuthLeftPanel
          logo={<RegistrationBrandLogo label="Diagnostic Lab" />}
          title={
            <>
              Register
              <br />
              your
              <br />
              <em className="text-[#6ee7b7]">lab.</em>
            </>
          }
          subtitle="Onboard a diagnostic lab with the same polished teal-and-white experience as the doctor teleconsultation flow."
          features={labFeatures}
          footer={<div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/70">Keep onboarding quick with just the essential lab and contact details.</div>}
        />

        <div className="flex flex-col justify-start bg-[#f8fafb] px-4 py-4 sm:px-6 md:px-8 md:py-5 xl:px-12 lg:py-5">
          <div className="mx-auto w-full max-w-[760px]">
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <AnimatedHomeLink />
            </div>

            <div className="rounded-[28px] border border-white/70 bg-white/95 p-5 shadow-[0_30px_80px_-30px_rgba(15,23,42,0.25)] backdrop-blur-xl sm:p-6">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">
                  <BadgeCheck className="h-4 w-4" />
                  Lab Onboarding
                </div>
                <h2 className="mt-4 text-2xl font-bold text-slate-900 sm:text-3xl">Register as Lab</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Share the main lab and contact details to create your lab account.
                </p>
              </div>

              {error ? <p className="mt-5 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p> : null}
              {successMessage ? <p className="mt-5 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{successMessage}</p> : null}

              <form className="mt-5 space-y-5" onSubmit={handleSubmit} noValidate>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 [&>div]:min-w-0">
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">Lab Name <span className="text-red-500">*</span></label>
                    <input className={`w-full rounded-2xl border bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:ring-4 ${fieldErrors.lab_name ? "border-red-300 focus:border-red-500 focus:ring-red-100" : "border-slate-200 focus:border-teal-500 focus:ring-teal-100"}`} placeholder="Enter lab name" value={form.lab_name} onChange={(event) => handleChange("lab_name", event.target.value)} required />
                    {fieldErrors.lab_name ? <p className="mt-1 text-xs text-red-500">{fieldErrors.lab_name}</p> : null}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">Owner / Contact Person <span className="text-red-500">*</span></label>
                    <input className={`w-full rounded-2xl border bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:ring-4 ${fieldErrors.owner_name ? "border-red-300 focus:border-red-500 focus:ring-red-100" : "border-slate-200 focus:border-teal-500 focus:ring-teal-100"}`} placeholder="Enter owner name" value={form.owner_name} onChange={(event) => handleChange("owner_name", event.target.value)} required />
                    {fieldErrors.owner_name ? <p className="mt-1 text-xs text-red-500">{fieldErrors.owner_name}</p> : null}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">Lab Mobile Number <span className="text-red-500">*</span></label>
                    <input type="tel" inputMode="numeric" maxLength={10} aria-invalid={Boolean(fieldErrors.lab_mobile_number)} className={`w-full rounded-2xl border bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:ring-4 ${fieldErrors.lab_mobile_number ? "border-red-300 focus:border-red-500 focus:ring-red-100" : "border-slate-200 focus:border-teal-500 focus:ring-teal-100"}`} placeholder="Enter lab contact number" value={form.lab_mobile_number} onChange={(event) => handleChange("lab_mobile_number", normalizePhoneInput(event.target.value))} required />
                    {fieldErrors.lab_mobile_number ? <p className="mt-1 text-xs text-red-500">{fieldErrors.lab_mobile_number}</p> : null}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">Lab Registration / License Number <span className="text-red-500">*</span></label>
                    <input className={`w-full rounded-2xl border bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:ring-4 ${fieldErrors.license_number ? "border-red-300 focus:border-red-500 focus:ring-red-100" : "border-slate-200 focus:border-teal-500 focus:ring-teal-100"}`} placeholder="Enter license number" value={form.license_number} onChange={(event) => handleChange("license_number", event.target.value)} required />
                    {fieldErrors.license_number ? <p className="mt-1 text-xs text-red-500">{fieldErrors.license_number}</p> : null}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">Email <span className="text-red-500">*</span></label>
                    <input className={`w-full rounded-2xl border bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:ring-4 ${fieldErrors.email ? "border-red-300 focus:border-red-500 focus:ring-red-100" : "border-slate-200 focus:border-teal-500 focus:ring-teal-100"}`} type="email" placeholder="lab@example.com" value={form.email} onChange={(event) => handleChange("email", event.target.value)} required />
                    {fieldErrors.email ? <p className="mt-1 text-xs text-red-500">{fieldErrors.email}</p> : null}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">Password <span className="text-red-500">*</span></label>
                    <input className={`w-full rounded-2xl border bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:ring-4 ${fieldErrors.password ? "border-red-300 focus:border-red-500 focus:ring-red-100" : "border-slate-200 focus:border-teal-500 focus:ring-teal-100"}`} type="password" placeholder="Create password" value={form.password} onChange={(event) => handleChange("password", event.target.value)} required />
                    {fieldErrors.password ? <p className="mt-1 text-xs text-red-500">{fieldErrors.password}</p> : null}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">Confirm Password <span className="text-red-500">*</span></label>
                    <input className={`w-full rounded-2xl border bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:ring-4 ${fieldErrors.confirm_password ? "border-red-300 focus:border-red-500 focus:ring-red-100" : "border-slate-200 focus:border-teal-500 focus:ring-teal-100"}`} type="password" placeholder="Confirm password" value={form.confirm_password} onChange={(event) => handleChange("confirm_password", event.target.value)} required />
                    {fieldErrors.confirm_password ? <p className="mt-1 text-xs text-red-500">{fieldErrors.confirm_password}</p> : null}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">State <span className="text-red-500">*</span></label>
                    <SearchableDropdown
                      value={selectedStateId}
                      onChange={handleStateChange}
                      icon={MapPin}
                      disabled={locationsLoading}
                      invalid={Boolean(fieldErrors.state)}
                      placeholder={locationsLoading ? "Loading states..." : "Select state / UT"}
                      searchPlaceholder="Search state / UT..."
                      options={indiaStates.map((state) => ({ value: String(state.id), label: state.state_name }))}
                    />
                    {fieldErrors.state ? <p className="mt-1 text-xs text-red-500">{fieldErrors.state}</p> : null}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">City <span className="text-red-500">*</span></label>
                    <SearchableDropdown
                      value={String(indiaCities.find((city) => city.city_name === form.city)?.id || "")}
                      onChange={handleCityChange}
                      icon={MapPin}
                      disabled={!selectedStateId || citiesLoading}
                      invalid={Boolean(fieldErrors.city)}
                      placeholder={!selectedStateId ? "Select state first" : citiesLoading ? "Loading cities..." : "Select city"}
                      searchPlaceholder="Search city..."
                      options={indiaCities.map((city) => ({ value: String(city.id), label: city.city_name }))}
                    />
                    {fieldErrors.city ? <p className="mt-1 text-xs text-red-500">{fieldErrors.city}</p> : null}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">Address <span className="text-red-500">*</span></label>
                  <textarea className={`min-h-[110px] w-full rounded-2xl border bg-white px-4 py-3 text-slate-900 outline-none transition focus:ring-4 ${fieldErrors.address ? "border-red-300 focus:border-red-500 focus:ring-red-100" : "border-slate-200 focus:border-teal-500 focus:ring-teal-100"}`} placeholder="Enter complete lab address" value={form.address} onChange={(event) => handleChange("address", event.target.value)} required />
                  {fieldErrors.address ? <p className="mt-1 text-xs text-red-500">{fieldErrors.address}</p> : null}
                </div>

                <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-teal-100 bg-teal-50/70 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-teal-300">
                  <input
                    type="checkbox"
                    checked={homeCollectionAvailable}
                    onChange={(event) => setHomeCollectionAvailable(event.target.checked)}
                    className="h-5 w-5 rounded border-teal-300 text-teal-600 focus:ring-teal-500"
                  />
                  <span>
                    Available for Home Collection
                    <span className="mt-0.5 block text-xs font-normal text-slate-500">Patients can request sample collection from their address.</span>
                  </span>
                </label>

                <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex min-w-[180px] items-center justify-center rounded-xl bg-gradient-to-r from-[#059669] to-[#0d9488] px-6 py-3 text-sm font-semibold text-white shadow-[0_4px_20px_rgba(5,150,105,0.3)] transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_30px_rgba(5,150,105,0.4)] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Register Lab"}
                  </button>
                  <Link to="/login" className="text-sm font-semibold text-teal-700 transition hover:text-teal-800">
                    Already registered? Login
                  </Link>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
