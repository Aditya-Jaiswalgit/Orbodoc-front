import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BriefcaseMedical, CircleDollarSign, Eye, EyeOff, Globe2, MapPin, ShieldCheck, Video } from "lucide-react";
import { AuthFonts } from "@/components/auth/AuthFonts";
import { AuthLeftPanel } from "@/components/auth/AuthLeftPanel";
import { RegistrationBrandLogo } from "@/components/auth/RegistrationBrandLogo";
import { AnimatedHomeLink } from "@/components/auth/AnimatedHomeLink";
import { SearchableDropdown } from "@/components/landing/doctorSearch";
import { API_ROOT } from "@/config/api";
import { REQUIRED_FIELD_MESSAGE } from "@/validation";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const initialForm = {
  full_name: "",
  email: "",
  phone: "",
  password: "",
  confirm_password: "",
  country: "India",
  state: "",
  city: "",
  specialization: "",
  qualification: "",
  registration_number: "",
  video_rate_per_minute: "",
};

const mobileRegex = /^[6-9]\d{9}$/;

const teleconsultationFeatures = [
  { text: "Build trust with patients through a verified professional profile.", icon: <ShieldCheck className="h-4 w-4" /> },
  { text: "Earn on your terms with flexible teleconsultation pricing.", icon: <CircleDollarSign className="h-4 w-4" /> },
  { text: "Start independent online practice without managing a full clinic setup.", icon: <BriefcaseMedical className="h-4 w-4" /> },
];

export default function SoloDoctorRegister() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState(initialForm);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [selectedStateId, setSelectedStateId] = useState("");
  const [statesLoading, setStatesLoading] = useState(false);
  const [citiesLoading, setCitiesLoading] = useState(false);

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
        if (mounted) {
          setStates(Array.isArray(result?.data) ? result.data : []);
        }
      } catch {
        if (mounted) {
          setStates([]);
        }
      } finally {
        if (mounted) {
          setStatesLoading(false);
        }
      }
    };

    void loadStates();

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
        if (mounted) {
          setCities(Array.isArray(result?.data) ? result.data : []);
        }
      } catch {
        if (mounted) {
          setCities([]);
        }
      } finally {
        if (mounted) {
          setCitiesLoading(false);
        }
      }
    };

    void loadCities();

    return () => {
      mounted = false;
    };
  }, [selectedStateId]);

  const handleChange = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      if (!current[field]) return current;
      return { ...current, [field]: "" };
    });
  };

  const handleStateChange = (stateId) => {
    const selectedState = states.find((state) => String(state.id) === stateId);
    setSelectedStateId(stateId);
    setCities([]);
    setFieldErrors((current) => ({
      ...current,
      state: "",
      city: "",
    }));
    setForm((current) => ({
      ...current,
      state: selectedState?.state_name || "",
      city: "",
    }));
  };

  const handleCityChange = (cityId) => {
    const selectedCity = cities.find((city) => String(city.id) === cityId);
    setFieldErrors((current) => ({
      ...current,
      city: "",
    }));
    setForm((current) => ({
      ...current,
      city: selectedCity?.city_name || "",
    }));
  };

  const validateForm = () => {
    const nextFieldErrors = {};
    const requiredFields = [
      "full_name",
      "email",
      "phone",
      "password",
      "confirm_password",
      "country",
      "state",
      "city",
      "specialization",
      "qualification",
      "registration_number",
      "video_rate_per_minute",
    ];

    const hasMissingField = requiredFields.some(
      (field) => !String(form[field]).trim(),
    );

    if (hasMissingField) {
      requiredFields.forEach((field) => {
        if (!String(form[field]).trim()) {
          nextFieldErrors[field] = REQUIRED_FIELD_MESSAGE;
        }
      });
    }

    if (form.phone.trim() && !mobileRegex.test(form.phone.trim())) {
      nextFieldErrors.phone = "Mobile number must be 10 digits and start with 6, 7, 8, or 9.";
    }

    if (form.email.trim() && !emailRegex.test(form.email.trim())) {
      nextFieldErrors.email = "Please enter a valid email address.";
    }

    if (form.password && form.password.length < 8) {
      nextFieldErrors.password = "Password must be at least 8 characters long.";
    }

    if (
      form.password &&
      form.confirm_password &&
      form.password !== form.confirm_password
    ) {
      nextFieldErrors.confirm_password = "Password and confirm password do not match.";
    }

    if (
      String(form.video_rate_per_minute).trim() &&
      Number(form.video_rate_per_minute) <= 0
    ) {
      nextFieldErrors.video_rate_per_minute = "Consultation fees must be greater than 0.";
    }

    setFieldErrors(nextFieldErrors);
    return Object.keys(nextFieldErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const isValid = validateForm();
    if (!isValid) {
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_ROOT}/doctors/register-solo`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          password: form.password,
          country: form.country,
          state: form.state,
          city: form.city,
          specialization: form.specialization,
          qualification: form.qualification.trim(),
          registration_number: form.registration_number.trim(),
          consultation_fee: Number(form.video_rate_per_minute),
          video_rate_per_minute: Number(form.video_rate_per_minute),
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result?.message || "Solo doctor registration failed");
      }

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
        toast.success("Registration completed successfully", {
          description: "Please sign in with your new doctor account.",
          duration: 4000,
        });
        navigate("/login", { replace: true });
        return;
      }

      // AuthContext normalizes the API's { data: { accessToken, user, ... } }
      // response and stores the complete doctor session before navigation.
      login(loginResult);
      toast.success("Registration completed successfully", {
        description: "Welcome! Redirecting to your doctor dashboard.",
        duration: 4000,
      });
      setForm(initialForm);
      setFieldErrors({});
      setSelectedStateId("");
      setCities([]);
      navigate("/dashboard", { replace: true });
    } catch (submitError) {
      toast.error("Registration failed", {
        description:
          submitError instanceof Error
            ? submitError.message
            : "Solo doctor registration failed",
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AuthFonts />
      <div className="solo-doctor-register grid items-stretch bg-[#f8fafb] lg:grid-cols-[1fr_0.92fr]">
        <div className="solo-doctor-register-left self-stretch [&>div]:h-full">
        <AuthLeftPanel
          logo={<RegistrationBrandLogo label="Teleconsultation" />}
          title={
            <>
              Register doctor
              <br />
              for
              <br />
              <em className="text-[#6ee7b7]">teleconsultation.</em>
            </>
          }
          subtitle="Create an independent doctor profile for marketplace-based video consultations with a clean approval workflow."
          features={teleconsultationFeatures}
          footer={
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/70">
              Approval, consultation pricing, and solo practice setup are handled in one onboarding flow.
            </div>
          }
        />
        </div>

        <div className="solo-doctor-register-right flex flex-col justify-start bg-[#f8fafb] px-4 py-3 sm:px-6 md:px-8 md:py-4 xl:px-12">
          <div className="mx-auto w-full max-w-[760px]">
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <AnimatedHomeLink />
            </div>

            <div className="solo-doctor-register-card rounded-[28px] border border-white/70 bg-white/95 p-4 shadow-[0_30px_80px_-30px_rgba(15,23,42,0.25)] backdrop-blur-xl sm:p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                    Register Doctor for Teleconsultation
                  </h2>
                  <p className="mt-1 text-sm leading-5 text-slate-600">
                    Complete your details to apply as an independent doctor for video consultancy access.
                  </p>
                </div>
              </div>

              <form className="mt-3 space-y-2" onSubmit={handleSubmit} noValidate>
                <div className="grid gap-2">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">Full Name <span className="text-red-500">*</span></label>
                  <input
                    className={`w-full rounded-2xl border bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:ring-4 ${
                      fieldErrors.full_name
                        ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                        : "border-slate-200 focus:border-teal-500 focus:ring-teal-100"
                    }`}
                    placeholder="Enter full name"
                    value={form.full_name}
                    onChange={(event) => handleChange("full_name", event.target.value)}
                    required
                  />
                  {fieldErrors.full_name ? <p className="mt-1 text-xs text-red-600">{fieldErrors.full_name}</p> : null}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">Email <span className="text-red-500">*</span></label>
                  <input
                    className={`w-full rounded-2xl border bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:ring-4 ${
                      fieldErrors.email
                        ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                        : "border-slate-200 focus:border-teal-500 focus:ring-teal-100"
                    }`}
                    type="email"
                    placeholder="Enter email address"
                    value={form.email}
                    onChange={(event) => handleChange("email", event.target.value)}
                    required
                  />
                  {fieldErrors.email ? <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p> : null}
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">Phone <span className="text-red-500">*</span></label>
                  <input
                    className={`w-full rounded-2xl border bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:ring-4 ${
                      fieldErrors.phone
                        ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                        : "border-slate-200 focus:border-teal-500 focus:ring-teal-100"
                    }`}
                    placeholder="Enter 10-digit mobile number"
                    inputMode="numeric"
                    maxLength={10}
                    value={form.phone}
                    onChange={(event) => handleChange("phone", event.target.value.replace(/\D/g, "").slice(0, 10))}
                    required
                  />
                  {fieldErrors.phone ? <p className="mt-1 text-xs text-red-600">{fieldErrors.phone}</p> : null}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">Password <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <input
                      className={`w-full rounded-2xl border bg-white px-4 py-2.5 pr-12 text-slate-900 outline-none transition focus:ring-4 ${
                        fieldErrors.password
                          ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                          : "border-slate-200 focus:border-teal-500 focus:ring-teal-100"
                      }`}
                      type={showPassword ? "text" : "password"}
                      placeholder="Create password"
                      minLength={8}
                      value={form.password}
                      onChange={(event) => handleChange("password", event.target.value)}
                      required
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                      className="absolute inset-y-0 right-3 inline-flex items-center justify-center text-slate-400 transition hover:text-slate-600 focus:outline-none"
                      onClick={() => setShowPassword((current) => !current)}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {fieldErrors.password ? (
                    <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
                  ) : (
                    <p className="mt-1 text-xs text-slate-500">Password must be at least 8 characters.</p>
                  )}
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">Confirm Password <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <input
                      className={`w-full rounded-2xl border bg-white px-4 py-2.5 pr-12 text-slate-900 outline-none transition focus:ring-4 ${
                        fieldErrors.confirm_password
                          ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                          : "border-slate-200 focus:border-teal-500 focus:ring-teal-100"
                      }`}
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Confirm password"
                      minLength={8}
                      value={form.confirm_password}
                      onChange={(event) => handleChange("confirm_password", event.target.value)}
                      required
                    />
                    <button
                      type="button"
                      aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                      aria-pressed={showConfirmPassword}
                      className="absolute inset-y-0 right-3 inline-flex items-center justify-center text-slate-400 transition hover:text-slate-600 focus:outline-none"
                      onClick={() => setShowConfirmPassword((current) => !current)}
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {fieldErrors.confirm_password ? <p className="mt-1 text-xs text-red-600">{fieldErrors.confirm_password}</p> : null}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">Specialization <span className="text-red-500">*</span></label>
                  <input
                    className={`w-full rounded-2xl border bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:ring-4 ${
                      fieldErrors.specialization
                        ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                        : "border-slate-200 focus:border-teal-500 focus:ring-teal-100"
                    }`}
                    placeholder="Enter specialization"
                    value={form.specialization}
                    onChange={(event) => handleChange("specialization", event.target.value)}
                    required
                  />
                  {fieldErrors.specialization ? <p className="mt-1 text-xs text-red-600">{fieldErrors.specialization}</p> : null}
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">Qualification <span className="text-red-500">*</span></label>
                  <input
                    className={`w-full rounded-2xl border bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:ring-4 ${
                      fieldErrors.qualification
                        ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                        : "border-slate-200 focus:border-teal-500 focus:ring-teal-100"
                    }`}
                    placeholder="e.g. MBBS, MD"
                    value={form.qualification}
                    onChange={(event) => handleChange("qualification", event.target.value)}
                    required
                  />
                  {fieldErrors.qualification ? <p className="mt-1 text-xs text-red-600">{fieldErrors.qualification}</p> : null}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">Country <span className="text-red-500">*</span></label>
                  <div className={fieldErrors.country ? "rounded-2xl ring-1 ring-red-300" : ""}>
                    <SearchableDropdown value={form.country} onChange={(value) => handleChange("country", value)} icon={Globe2} invalid={Boolean(fieldErrors.country)} placeholder="Select country" searchPlaceholder="Search country..." options={[{ value: "India", label: "India" }]} />
                  </div>
                  {fieldErrors.country ? <p className="mt-1 text-xs text-red-600">{fieldErrors.country}</p> : null}
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">State <span className="text-red-500">*</span></label>
                  <div className={fieldErrors.state ? "rounded-2xl ring-1 ring-red-300" : ""}>
                    <SearchableDropdown value={selectedStateId} onChange={handleStateChange} icon={MapPin} invalid={Boolean(fieldErrors.state)} disabled={statesLoading} placeholder={statesLoading ? "Loading states..." : "Select state"} searchPlaceholder="Search state..." options={states.map((state) => ({ value: String(state.id), label: state.state_name }))} />
                  </div>
                  {fieldErrors.state ? <p className="mt-1 text-xs text-red-600">{fieldErrors.state}</p> : null}
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">City <span className="text-red-500">*</span></label>
                  <div className={fieldErrors.city ? "rounded-2xl ring-1 ring-red-300" : ""}>
                    <SearchableDropdown value={String(cities.find((city) => city.city_name === form.city)?.id || "")} onChange={handleCityChange} icon={MapPin} invalid={Boolean(fieldErrors.city)} disabled={!selectedStateId || citiesLoading} placeholder={!selectedStateId ? "Select state first" : citiesLoading ? "Loading cities..." : "Select city"} searchPlaceholder="Search city..." options={cities.map((city) => ({ value: String(city.id), label: city.city_name }))} />
                  </div>
                  {fieldErrors.city ? <p className="mt-1 text-xs text-red-600">{fieldErrors.city}</p> : null}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-slate-700">Registration Number <span className="text-red-500">*</span></label>
                  <input
                    className={`w-full rounded-2xl border bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:ring-4 ${
                      fieldErrors.registration_number
                        ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                        : "border-slate-200 focus:border-teal-500 focus:ring-teal-100"
                    }`}
                    placeholder="Enter medical registration number"
                    value={form.registration_number}
                    onChange={(event) => handleChange("registration_number", event.target.value)}
                    required
                  />
                  {fieldErrors.registration_number ? <p className="mt-1 text-xs text-red-600">{fieldErrors.registration_number}</p> : null}
                </div>
                <div>
                    <label className="mb-1.5 block text-sm font-semibold text-slate-700">Consultation Fees <span className="text-red-500">*</span></label>
                    <input
                      className={`w-full rounded-2xl border bg-white px-4 py-2.5 text-slate-900 outline-none transition focus:ring-4 ${
                        fieldErrors.video_rate_per_minute
                          ? "border-red-300 focus:border-red-500 focus:ring-red-100"
                          : "border-slate-200 focus:border-teal-500 focus:ring-teal-100"
                      }`}
                      type="number"
                      min="1"
                      step="0.01"
                      placeholder="Enter consultation fees"
                      value={form.video_rate_per_minute}
                      onChange={(event) => handleChange("video_rate_per_minute", event.target.value)}
                      required
                    />
                    {fieldErrors.video_rate_per_minute ? <p className="mt-1 text-xs text-red-600">{fieldErrors.video_rate_per_minute}</p> : null}
                </div>
              </div>
              </div>

                <div className="mt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex min-w-[180px] items-center justify-center rounded-xl bg-gradient-to-r from-[#059669] to-[#0d9488] px-6 py-3 text-sm font-semibold text-white shadow-[0_4px_20px_rgba(5,150,105,0.3)] transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_30px_rgba(5,150,105,0.4)] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {loading ? "Submitting..." : "Register Now"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
