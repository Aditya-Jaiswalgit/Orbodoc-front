import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { getDashboardPathByRole } from "@/features/navigation/roleNavigation";
import { SignupApiError, fetchCities, fetchStates, registerAdmin, registerClinic } from "@/services/api/auth/signupService";
import { useSignupForgotPassword } from "@/hooks/auth/useSignupForgotPassword";
import type {
  AuthTab,
  IndiaCity,
  IndiaState,
  PatientLoginForm,
  RegistrationErrors,
  RegistrationForm,
  StaffLoginForm,
} from "@/types/auth/signup";
import { getApiErrorMessage, getRoleFromSession } from "@/utils/authSession";
import {
  INVALID_EMAIL_MESSAGE,
  TEN_DIGIT_PHONE_MESSAGE,
  isTenDigitPhone,
  phoneDigits,
  validateMatchingPassword,
  validatePasswordLength,
  validateRequiredEmail,
  validateRequiredField,
} from "@/validation";

const defaultRegistrationForm: RegistrationForm = {
  clinic_name: "",
  clinic_phone: "",
  clinic_email: "",
  clinic_address: "",
  clinic_city: "",
  clinic_state: "",
  facility_category: "",
  registration_number: "",
  accreditation_number: "",
  bed_capacity: "",
  owner_name: "",
  owner_email: "",
  owner_phone: "",
  owner_password: "",
  owner_confirm_password: "",
  doctor_specialization: "",
  doctor_experience: "",
  doctor_qualification: "",
  doctor_registration_no: "",
  doctor_department: "",
  doctor_consultation_fee: "",
};

export function useSignupPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { loginStaff, loginPatient } = useAuth();
  const pricingSource = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const rawEntity = String(params.get("entity_type") || "clinic").trim().toLowerCase();
    return {
      source: params.get("source"),
      planId: params.get("plan_id"),
      billingCycle: params.get("billing_cycle") || "monthly",
      entityType: (rawEntity === "hospital" ? "hospital" : "clinic") as "clinic" | "hospital",
      tab: params.get("tab"),
    };
  }, [location.search]);
  const isHospitalSignup = pricingSource.entityType === "hospital";
  const isPlanSignup =
    pricingSource.source === "pricing" && Boolean(pricingSource.planId);
  const initialTab: AuthTab =
    location.pathname === "/login"
      ? pricingSource.tab === "patient"
        ? "patient"
        : "staff"
      : isPlanSignup
        ? "signup"
        : "staff";

  const [activeTab, setActiveTab] = useState<AuthTab>(initialTab);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showStaffPass, setShowStaffPass] = useState(false);
  const [showPatientPass, setShowPatientPass] = useState(false);
  const [isDoctor, setIsDoctor] = useState(false);
  const [registrationForm, setRegistrationForm] = useState(defaultRegistrationForm);
  const [registrationErrors, setRegistrationErrors] = useState<RegistrationErrors>({});
  const [staffForm, setStaffForm] = useState<StaffLoginForm>({ email: "", password: "" });
  const [patientForm, setPatientForm] = useState<PatientLoginForm>({ phone: "", password: "" });
  const [indiaStates, setIndiaStates] = useState<IndiaState[]>([]);
  const [indiaCities, setIndiaCities] = useState<IndiaCity[]>([]);
  const [selectedStateId, setSelectedStateId] = useState("");
  const [locationsLoading, setLocationsLoading] = useState(false);
  const [citiesLoading, setCitiesLoading] = useState(false);
  const { forgotState, setForgotState, forgotActions } = useSignupForgotPassword(
    staffForm.email,
  );

  useEffect(() => {
    if (location.pathname === "/signup" && !isPlanSignup) {
      navigate("/login", { replace: true });
      return;
    }
    setActiveTab(initialTab);
    setError("");
  }, [initialTab, isPlanSignup, location.pathname, navigate]);

  useEffect(() => {
    let mounted = true;
    setLocationsLoading(true);
    fetchStates().then((rows) => mounted && setIndiaStates(rows)).catch(() => mounted && setIndiaStates([])).finally(() => mounted && setLocationsLoading(false));
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    if (!selectedStateId) {
      setIndiaCities([]);
      return () => {
        mounted = false;
      };
    }
    setCitiesLoading(true);
    fetchCities(selectedStateId).then((rows) => mounted && setIndiaCities(rows)).catch(() => mounted && setIndiaCities([])).finally(() => mounted && setCitiesLoading(false));
    return () => {
      mounted = false;
    };
  }, [selectedStateId]);

  const validateRegistration = () => {
    const nextErrors: RegistrationErrors = {
      clinic_name: validateRequiredField(registrationForm.clinic_name, `${isHospitalSignup ? "Hospital" : "Clinic"} name is required`),
      clinic_phone:
        validateRequiredField(registrationForm.clinic_phone, `${isHospitalSignup ? "Hospital" : "Clinic"} phone is required`) ||
        (!isTenDigitPhone(registrationForm.clinic_phone)
          ? TEN_DIGIT_PHONE_MESSAGE
          : ""),
      clinic_email:
        registrationForm.clinic_email.trim() &&
        validateRequiredEmail(registrationForm.clinic_email) === INVALID_EMAIL_MESSAGE
          ? "Enter a valid clinic email"
          : "",
      owner_name: validateRequiredField(registrationForm.owner_name, "Full name is required"),
      owner_email: validateRequiredEmail(registrationForm.owner_email),
      owner_phone:
        validateRequiredField(registrationForm.owner_phone, "Phone number is required") ||
        (!isTenDigitPhone(registrationForm.owner_phone)
          ? TEN_DIGIT_PHONE_MESSAGE
          : ""),
      owner_password: validatePasswordLength(registrationForm.owner_password),
      owner_confirm_password:
        validateRequiredField(registrationForm.owner_confirm_password, "Confirm password is required") ||
        validateMatchingPassword(
          registrationForm.owner_password,
          registrationForm.owner_confirm_password,
        ),
    };

    if (isDoctor) {
      nextErrors.doctor_department = validateRequiredField(registrationForm.doctor_department, "Department is required");
      nextErrors.doctor_specialization = validateRequiredField(registrationForm.doctor_specialization, "Specialization is required");
      nextErrors.doctor_registration_no = validateRequiredField(registrationForm.doctor_registration_no, "Registration number is required");
      nextErrors.doctor_consultation_fee = validateRequiredField(registrationForm.doctor_consultation_fee, "Consultation fee is required");
    }

    const cleaned = Object.fromEntries(
      Object.entries(nextErrors).filter(([, value]) => value),
    ) as RegistrationErrors;
    setRegistrationErrors(cleaned);
    return cleaned;
  };

  const switchTab = (tab: AuthTab) => {
    if (tab === "signup" && !isPlanSignup) return;
    setError("");
    setActiveTab(tab);
  };

  const handleRegistrationFieldChange = (
    field: keyof RegistrationForm,
    value: string,
  ) => {
    setRegistrationForm((previous) => ({ ...previous, [field]: value }));
    setRegistrationErrors((previous) => ({
      ...previous,
      [field]:
        (field === "clinic_phone" || field === "owner_phone") &&
        value.trim() &&
        !isTenDigitPhone(value)
          ? TEN_DIGIT_PHONE_MESSAGE
          : undefined,
    }));
  };

  const handleCombinedRegistration = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    const nextErrors = validateRegistration();
    if (Object.keys(nextErrors).length > 0) return;
    if (!pricingSource.planId) return setError("Missing plan selection. Please restart registration.");

    setIsLoading(true);
    try {
      const selectedCityId = indiaCities.find(
        (city) => city.city_name === registrationForm.clinic_city,
      )?.id;
      const clinicResult = await registerClinic({
        plan_id: Number(pricingSource.planId),
        entity_type: pricingSource.entityType,
        facility_category: registrationForm.facility_category?.trim() || null,
        registration_number: isHospitalSignup ? registrationForm.registration_number?.trim() || null : null,
        accreditation_number: isHospitalSignup ? registrationForm.accreditation_number?.trim() || null : null,
        bed_capacity: isHospitalSignup && registrationForm.bed_capacity?.trim() ? Math.max(0, Math.floor(Number(registrationForm.bed_capacity))) : 0,
        clinic_name: registrationForm.clinic_name,
        clinic_phone: registrationForm.clinic_phone,
        clinic_email: registrationForm.clinic_email.trim() || null,
        clinic_address: registrationForm.clinic_address.trim() || null,
        city_id: selectedCityId ? Number(selectedCityId) : null,
        state_id: selectedStateId ? Number(selectedStateId) : null,
      });
      const adminRegistration = {
        clinic_id: clinicResult?.clinic_id,
        plan_id: Number(pricingSource.planId),
        billing_cycle: pricingSource.billingCycle,
        full_name: registrationForm.owner_name,
        email: registrationForm.owner_email,
        phone: registrationForm.owner_phone,
        password: registrationForm.owner_password,
        confirm_password: registrationForm.owner_confirm_password,
        ...(isDoctor
          ? {
              role: "doctor",
              is_doctor: 1,
              specialization: registrationForm.doctor_specialization || null,
              qualification: registrationForm.doctor_qualification || null,
              registration_number: registrationForm.doctor_registration_no || null,
              experience_years: registrationForm.doctor_experience
                ? Number(registrationForm.doctor_experience)
                : null,
              department: registrationForm.doctor_department || null,
              consultation_fee: registrationForm.doctor_consultation_fee
                ? Number(registrationForm.doctor_consultation_fee)
                : null,
            }
          : {}),
      };

      const selectedPrice = Number(
        pricingSource.billingCycle === "yearly"
          ? clinicResult?.prices?.yearly
          : clinicResult?.prices?.monthly,
      );
      const isFreePlan = clinicResult?.requires_payment === false || selectedPrice === 0;

      if (isFreePlan) {
        await registerAdmin(adminRegistration);
        await loginStaff(registrationForm.owner_email, registrationForm.owner_password);
        sessionStorage.removeItem("registration_admin_prefill");
        navigate(getDashboardPathByRole(getRoleFromSession()), { replace: true });
        return;
      }

      sessionStorage.setItem(
        "registration_admin_prefill",
        JSON.stringify(adminRegistration),
      );
      navigate(
        `/register/payment?clinic_id=${clinicResult?.clinic_id}&plan_id=${Number(pricingSource.planId)}&billing_cycle=${pricingSource.billingCycle}`,
        { replace: true },
      );
    } catch (signupError) {
      if (signupError instanceof SignupApiError && signupError.code === "DUPLICATE_ENTRY") {
        const field =
          signupError.field === "clinic_email"
            ? "clinic_email"
            : signupError.field === "email"
              ? "owner_email"
              : signupError.field === "clinic_phone"
                ? "clinic_phone"
                : signupError.field === "phone"
                  ? "owner_phone"
                  : null;

        if (field) {
          setRegistrationErrors((previous) => ({
            ...previous,
            [field]: signupError.message,
          }));
          setError("");
        } else {
          setError(signupError.message);
        }
      } else {
        setError(signupError instanceof Error ? signupError.message : "Registration failed");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleStaffSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!staffForm.email || !staffForm.password) return setError("Email and password are required");
    setIsLoading(true);
    try {
      await loginStaff(staffForm.email, staffForm.password);
      navigate(getDashboardPathByRole(getRoleFromSession()), { replace: true });
    } catch (loginError) {
      setError(getApiErrorMessage(loginError, "Invalid credentials"));
    } finally {
      setIsLoading(false);
    }
  };

  const handlePatientSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if ("stopPropagation" in event) {
      event.stopPropagation();
    }
    setError("");
    if (!patientForm.phone || !patientForm.password) return setError("Phone and password are required");
    if (!isTenDigitPhone(patientForm.phone)) return setError(TEN_DIGIT_PHONE_MESSAGE);
    setIsLoading(true);
    try {
      console.log("[Patient Login Debug] Submit payload:", {
        phone: phoneDigits(patientForm.phone),
        passwordLength: patientForm.password.length,
      });
      await loginPatient(phoneDigits(patientForm.phone), patientForm.password);
      console.log("[Patient Login Debug] Login succeeded");
      navigate(getDashboardPathByRole(getRoleFromSession()), { replace: true });
    } catch (loginError) {
      console.error("[Patient Login Debug] Login failed:", loginError);
      setError(getApiErrorMessage(loginError, "Invalid credentials"));
    } finally {
      setIsLoading(false);
    }
  };

  return {
    activeTab,
    billingCycle: pricingSource.billingCycle,
    error,
    isDoctor,
    isLoading,
    isPlanSignup,
    isHospitalSignup,
    entityType: pricingSource.entityType,
    staffForm,
    patientForm,
    registrationForm,
    registrationErrors,
    indiaStates,
    indiaCities,
    selectedStateId,
    locationsLoading,
    citiesLoading,
    forgotState,
    showPass,
    showConfirm,
    showStaffPass,
    showPatientPass,
    setShowPass,
    setShowConfirm,
    setShowStaffPass,
    setShowPatientPass,
    setIsDoctor,
    setStaffForm,
    setPatientForm,
    switchTab,
    handleRegistrationFieldChange,
    handleCombinedRegistration,
    handleStaffSubmit,
    handlePatientSubmit,
    forgotActions,
    setSelectedStateId,
    setRegistrationForm,
    setForgotState,
    setError,
  };
}
