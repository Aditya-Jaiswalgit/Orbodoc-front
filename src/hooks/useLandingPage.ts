import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { fallbackPricingPlans } from "@/constants/landing";
import type { LandingDoctor } from "@/components/landing/doctorSearch";
import { API_ORIGIN, API_ROOT } from "@/config/api";
import { useAuth } from "@/contexts/AuthContext";
import { fetchCities, fetchStates } from "@/services/api/auth/signupService";
import { apiRequest } from "@/services/api/client";
import type { IndiaCity, IndiaState } from "@/types/auth/signup";
import type {
  ActivatedSubscription,
  PricingCard,
  SubscriptionPlanApi,
  SubscriptionPlansResponse,
} from "@/types/landing";
import { isTenDigitPhone, normalizePhoneInput } from "@/utils/phoneValidation";
import {
  startMarketplaceWalletRecharge,
  startPatientWalletRecharge,
} from "@/lib/patientWalletRecharge";

const normalizeIndianMobileNumber = normalizePhoneInput;
const isValidIndianMobileNumber = isTenDigitPhone;
const getTodayYmd = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export function useLandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated, token, user } = useAuth();
  const [apiPlans, setApiPlans] = useState<SubscriptionPlanApi[]>([]);
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [pricingEntityTab, setPricingEntityTab] = useState<"clinic" | "hospital">("clinic");
  const [menuOpen, setMenuOpen] = useState(false);
  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [activatingPlanId, setActivatingPlanId] = useState<number | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<PricingCard | null>(null);
  const [paymentConfirmOpen, setPaymentConfirmOpen] = useState(false);
  const pricingScrollRef = useRef<HTMLDivElement | null>(null);
  const [pricingPosition, setPricingPosition] = useState(0);
  const [pricingTotalPositions, setPricingTotalPositions] = useState(1);
  const [doctorSearchQuery, setDoctorSearchQuery] = useState("");
  const [doctorStateId, setDoctorStateId] = useState("all");
  const [doctorCity, setDoctorCity] = useState("all");
  const [doctorSpecialty, setDoctorSpecialty] = useState("all");
  const [doctors, setDoctors] = useState<LandingDoctor[]>([]);
  const [doctorStates, setDoctorStates] = useState<IndiaState[]>([]);
  const [doctorCities, setDoctorCities] = useState<string[]>([]);
  const [doctorSpecialties, setDoctorSpecialties] = useState<string[]>([]);
  const [doctorLoading, setDoctorLoading] = useState(true);
  const [doctorError, setDoctorError] = useState("");
  const [doctorStatesLoading, setDoctorStatesLoading] = useState(false);
  const [doctorCitiesLoading, setDoctorCitiesLoading] = useState(false);
  const [consultationForm, setConsultationForm] = useState({
    fullName: "",
    phoneNumber: "",
    patientDateOfBirth: "",
    preferredSpecialty: "",
    symptoms: "",
    preferredDate: "",
    preferredTime: "",
    selectedDoctorId: "",
    selectedMode: "video" as "video" | "chat",
    selectedClinicId: "",
    patientFound: false,
  });
  const [consultationLookupLoading, setConsultationLookupLoading] = useState(false);
  const [consultationSlots, setConsultationSlots] = useState<string[]>([]);
  const [consultationSlotsLoading, setConsultationSlotsLoading] = useState(false);
  const [consultationSubmitting, setConsultationSubmitting] = useState(false);
  const [consultationWalletBalance, setConsultationWalletBalance] = useState(0);
  const [consultationWalletLoading, setConsultationWalletLoading] = useState(false);
  const [consultationRechargeOpen, setConsultationRechargeOpen] = useState(false);
  const [consultationRechargeAmount, setConsultationRechargeAmount] = useState("500");
  const [consultationRecharging, setConsultationRecharging] = useState(false);
  const [consultationModalOpen, setConsultationModalOpen] = useState(false);
  const [selectedConsultationDoctor, setSelectedConsultationDoctor] = useState<LandingDoctor | null>(null);
  const [consultationLookupStatus, setConsultationLookupStatus] = useState<"idle" | "found" | "not_found" | "prepared">("idle");
  const [consultationSuccess, setConsultationSuccess] = useState<{
    open: boolean;
    patientName: string;
    phone: string;
    appointmentDate: string;
    appointmentTime: string;
    generatedPassword: string | null;
  }>({
    open: false,
    patientName: "",
    phone: "",
    appointmentDate: "",
    appointmentTime: "",
    generatedPassword: null,
  });
  const lastAutoLookupPhoneRef = useRef("");
  const [consultationPreparedPassword, setConsultationPreparedPassword] = useState<string | null>(null);

  const normalizeDoctor = (doctor: Record<string, unknown>): LandingDoctor => {
    const id = String(doctor.id ?? doctor.doctor_id ?? crypto.randomUUID());
    const videoRate = Number(doctor.video_rate_per_minute ?? 0);
    const consultationFee = Number(doctor.consultation_fee ?? 0);
    const doctorType = String(doctor.doctor_type ?? "");
    const sessionDurationMinutes = Math.max(Number(doctor.session_duration_minutes ?? 15) || 15, 5);
    const derivedFee =
      doctorType === "independent_doctor"
        ? Math.max(Math.round(videoRate * sessionDurationMinutes), 0)
        : consultationFee > 0
          ? consultationFee
          : Math.max(Math.round(videoRate * sessionDurationMinutes), 0);
    const reviewsCount = Number(doctor.reviews_count ?? 0);
    const rawExperienceYears = doctor.experience_years ?? doctor.experienceYears;
    const parsedExperienceYears = Number(rawExperienceYears);
    const experienceYears =
      rawExperienceYears !== null &&
      rawExperienceYears !== undefined &&
      rawExperienceYears !== "" &&
      Number.isFinite(parsedExperienceYears) &&
      parsedExperienceYears >= 0
        ? parsedExperienceYears
        : undefined;
    const rawProfilePhoto = String(
      doctor.profile_photo_url ?? doctor.profilePhotoUrl ?? "",
    ).trim();
    const profilePhotoUrl = rawProfilePhoto
      ? /^(https?:\/\/|data:image\/|blob:)/i.test(rawProfilePhoto)
        ? rawProfilePhoto
        : `${API_ORIGIN}${rawProfilePhoto.startsWith("/") ? "" : "/"}${rawProfilePhoto}`
      : "";

    return {
      id,
      clinicId: String(doctor.clinic_id ?? doctor.clinicId ?? ""),
      clinicName: String(doctor.clinic_name ?? doctor.clinicName ?? ""),
      fullName: String(doctor.full_name ?? doctor.name ?? "Doctor"),
      specialization: String(doctor.specialization ?? doctor.department ?? "General Physician"),
      department: String(doctor.department ?? "").trim() || undefined,
      qualification: String(doctor.qualification ?? "").trim() || undefined,
      experienceYears,
      doctorType,
      consultationFee,
      videoRatePerMinute: videoRate,
      avgRating: Number(doctor.avg_rating ?? (reviewsCount > 0 ? 4.8 : 4.9)),
      reviewsCount: reviewsCount || 100 + (Number(id.replace(/\D/g, "")) % 800 || 0),
      sessionFee: derivedFee || 499,
      sessionDurationMinutes,
      pricingLabel: doctorType === "independent_doctor" ? "15 min video" : "consultation",
      supportsVideo: Number(doctor.is_video_enabled ?? 1) === 1,
      avatarColor: doctor.avatar_color ? String(doctor.avatar_color) : null,
      profilePhotoUrl,
      city: String(doctor.city ?? "Online"),
    };
  };

  const fetchDoctors = useCallback(async () => {
    setDoctorLoading(true);
    setDoctorError("");

    try {
      const params = new URLSearchParams();
      if (doctorSearchQuery.trim()) params.set("query", doctorSearchQuery.trim());
      if (doctorCity !== "all") params.set("city", doctorCity);
      if (doctorSpecialty !== "all") params.set("specialty", doctorSpecialty);
      params.set("limit", "24");

      const result = await apiRequest<Record<string, unknown>[]>(
        `/doctors/marketplace${params.toString() ? `?${params.toString()}` : ""}`,
      );

      const rows = Array.isArray(result) ? result : [];
      const normalizedDoctors = rows.map((doctor) => normalizeDoctor(doctor));

      setDoctors(normalizedDoctors);
      setDoctorSpecialties((current) => {
        const next = new Set([...current, ...normalizedDoctors.map((doctor) => doctor.specialization).filter(Boolean)]);
        return Array.from(next);
      });
    } catch (error) {
      setDoctorError(error instanceof Error ? error.message : "Failed to load doctors");
      setDoctors([]);
    } finally {
      setDoctorLoading(false);
    }
  }, [doctorCity, doctorSearchQuery, doctorSpecialty]);

  const scrollToSection = (target: string) => {
    setMenuOpen(false);
    setJoinModalOpen(false);

    if (target === "home") {
      navigate("/");
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          window.scrollTo({ top: 0, behavior: "smooth" });
        });
      });
      return;
    }
    if (target === "video-consultation") {
      navigate("/video-consultation");
      return;
    }
    if (target === "symptom-search") {
      navigate("/lab-tests");
      return;
    }
    if (target === "contact") {
      navigate("/contact");
      return;
    }
    if (target === "features") {
      navigate("/features");
      return;
    }

    const section = document.getElementById(target);
    if (section) {
      section.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    navigate(`/#${target}`);
  };

  const getOwnerUserId = () => {
    const readUserId = (rawUser: string | null) => {
      if (!rawUser) return null;
      try {
        const user = JSON.parse(rawUser) as { user_id?: string | number; id?: string | number; owner_user_id?: string | number };
        const owner = Number(user.owner_user_id ?? user.user_id ?? user.id);
        return Number.isFinite(owner) && owner > 0 ? owner : null;
      } catch {
        return null;
      }
    };
    return readUserId(sessionStorage.getItem("saas_auth_user")) || readUserId(sessionStorage.getItem("user"));
  };

  const currentRole = String(
    user?.role ?? user?.roleName ?? user?.role_name ?? "",
  )
    .trim()
    .toLowerCase();
  const isPatientUser = currentRole === "patient";
  const selectedConsultationDoctorInfo = useMemo(
    () =>
      selectedConsultationDoctor ||
      doctors.find((doctor) => doctor.id === consultationForm.selectedDoctorId) ||
      null,
    [consultationForm.selectedDoctorId, doctors, selectedConsultationDoctor],
  );
  const consultationPricingSummary = useMemo(() => {
    if (!selectedConsultationDoctorInfo || consultationForm.selectedMode !== "video") return null;
    return {
      mode: "fixed_fee" as const,
      label: "Video consultation fee",
      helper: "Booking par charge nahi hoga. Call start hote hi consultation fee deduct hogi.",
      amount: Number(selectedConsultationDoctorInfo.consultationFee || 0),
    };
  }, [consultationForm.selectedMode, selectedConsultationDoctorInfo]);
  const consultationHasInsufficientWallet =
    consultationPricingSummary !== null &&
    consultationPricingSummary.amount > 0 &&
    consultationWalletBalance < consultationPricingSummary.amount;
  const consultationAvailableTalkMinutes = 0;
  const formatMoney = (value: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number.isFinite(value) ? value : 0);

  const loadMarketplacePatientWallet = useCallback(async (phone: string) => {
    const normalizedPhone = normalizeIndianMobileNumber(phone);
    if (!isValidIndianMobileNumber(normalizedPhone)) {
      setConsultationWalletBalance(0);
      setConsultationWalletLoading(false);
      return;
    }

    setConsultationWalletLoading(true);
    try {
      const response = await fetch(
        `${API_ROOT}/doctors/marketplace/wallet/balance?phone=${encodeURIComponent(normalizedPhone)}`,
      );
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to load wallet balance");
      }
      setConsultationWalletBalance(Number(result?.data?.balance || 0));
    } catch (error) {
      setConsultationWalletBalance(0);
      toast.error(error instanceof Error ? error.message : "Failed to load wallet balance");
    } finally {
      setConsultationWalletLoading(false);
    }
  }, []);

  const prepareMarketplacePatient = async (fullName: string, phone: string, dateOfBirth: string) => {
    const normalizedPhone = normalizeIndianMobileNumber(phone);
    const trimmedName = String(fullName || "").trim();
    if (!isValidIndianMobileNumber(normalizedPhone) || !trimmedName || !dateOfBirth || !consultationForm.selectedDoctorId) {
      return;
    }

    const response = await fetch(`${API_ROOT}/doctors/marketplace/prepare-patient`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        doctor_id: Number(consultationForm.selectedDoctorId),
        clinic_id: consultationForm.selectedClinicId ? Number(consultationForm.selectedClinicId) : undefined,
        full_name: trimmedName,
        phone: normalizedPhone,
        date_of_birth: dateOfBirth,
      }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result?.success) {
      throw new Error(result?.message || "Failed to prepare patient");
    }

    setConsultationForm((current) => ({
      ...current,
      fullName: String(result?.data?.full_name || trimmedName),
      phoneNumber: String(result?.data?.phone || normalizedPhone),
      patientFound: true,
    }));
    setConsultationLookupStatus("prepared");
    setConsultationWalletBalance(Number(result?.data?.wallet_balance || 0));
    setConsultationPreparedPassword(
      typeof result?.data?.generated_password === "string" && result.data.generated_password
        ? result.data.generated_password
        : null,
    );
    return result;
  };

  const activatePlan = async (planId?: number) => {
    if (!planId) return toast.error("Plan is not loaded yet. Please try again.");
    const ownerUserId = getOwnerUserId();
    if (!ownerUserId) {
      const search = new URLSearchParams({ plan_id: String(planId), billing_cycle: billingCycle, source: "pricing" });
      return navigate(`/signup?${search.toString()}`);
    }
    setActivatingPlanId(planId);
    try {
      const result = await apiRequest<ActivatedSubscription>("/saasSubscriptions/add", {
        method: "POST",
        body: JSON.stringify({ owner_user_id: ownerUserId, plan_id: planId, billing_cycle: billingCycle }),
      });
      toast.success(`${result.plan_name} plan activated. Valid till ${new Date(result.ends_at).toLocaleDateString("en-IN")}`);
      navigate("/dashboard");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Plan activation failed");
    } finally {
      setActivatingPlanId(null);
    }
  };

  const pricingCards = useMemo<PricingCard[]>(() => {
    const prettifyFeature = (value: string) => value.split("_").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
    if (!apiPlans.length) {
      if (pricingEntityTab === "hospital") {
        return [
          { planId: 7, name: "Hospital Starter", targetEntity: "hospital", maxBeds: 30, monthlyPrice: "Rs 4,999", yearlyPrice: "Rs 49,990", monthlyPeriod: "/month", yearlyPeriod: "/year", summary: "Single hospital setup with OPD, IPD foundations, and billing.", featured: false, features: ["Up to 30 Beds", "Up to 30 Staff Users", "OPD, Lab & Pharmacy", "Role-based HIS Access"], isPaid: true },
          { planId: 8, name: "Hospital Pro", targetEntity: "hospital", maxBeds: 100, monthlyPrice: "Rs 11,999", yearlyPrice: "Rs 1,19,990", monthlyPeriod: "/month", yearlyPeriod: "/year", summary: "Full multispecialty hospital workflows for growing teams.", featured: true, features: ["Up to 100 Beds", "Up to 100 Staff Users", "Nursing, Rounds & Radiology", "Billing, Refunds & Insurance"], isPaid: true },
          { planId: 9, name: "Hospital Enterprise", targetEntity: "hospital", maxBeds: 500, monthlyPrice: "Rs 24,999", yearlyPrice: "Rs 2,49,990", monthlyPeriod: "/month", yearlyPeriod: "/year", summary: "Multi-branch hospital chains with centralized control.", featured: false, features: ["Up to 5 Branches", "Up to 500 Beds", "Unlimited Staff Users", "OT, Analytics & API Ready"], isPaid: true },
        ];
      }
      return fallbackPricingPlans.map((plan, index) => ({
        planId: index + 1,
        name: plan.name,
        targetEntity: "clinic",
        summary: plan.summary,
        featured: plan.featured,
        features: plan.features,
        monthlyPrice: plan.price,
        yearlyPrice: plan.price,
        monthlyPeriod: plan.period,
        yearlyPeriod: plan.period,
        isPaid: !plan.price.toLowerCase().includes("free"),
      }));
    }
    const filteredPlans = apiPlans.filter((plan) => (plan.target_entity || "clinic") === pricingEntityTab);
    return filteredPlans.map((plan) => {
      const isHosp = (plan.target_entity || "clinic") === "hospital";
      const enabledFeatures = (plan.features || [])
        .filter((feature) => Number(feature.is_enabled) === 1 && feature.object_name)
        .map((feature) => prettifyFeature(String(feature.object_name)));
      const hospitalHighlights = isHosp
        ? [
            Number(plan.max_beds) > 0 ? `Up to ${plan.max_beds} Beds` : "Flexible Bed Capacity",
            plan.max_staff ? `Up to ${plan.max_staff} Staff Users` : "Unlimited Staff Users",
            plan.plan_type === "multi" ? `Up to ${plan.max_clinics || 5} Branches` : "Single Hospital Workspace",
            ...enabledFeatures,
          ].slice(0, 6)
        : enabledFeatures.slice(0, 6);
      return {
        planId: plan.id,
        name: isHosp && plan.plan_name.toLowerCase() === "free" ? `Free (${plan.plan_type === "multi" ? "Multi-Branch" : "Single"})` : !isHosp && plan.plan_name.toLowerCase() === "free" ? `Free (${plan.plan_type === "multi" ? "Multi-Clinic" : "Single"})` : plan.plan_name,
        targetEntity: isHosp ? "hospital" : "clinic",
        maxBeds: plan.max_beds ?? 0,
        monthlyPrice: Number(plan.price_monthly) > 0 ? `Rs ${Number(plan.price_monthly).toLocaleString("en-IN")}` : "Free",
        yearlyPrice: Number(plan.price_yearly) > 0 ? `Rs ${Number(plan.price_yearly).toLocaleString("en-IN")}` : Number(plan.price_monthly) > 0 ? `Rs ${Number(plan.price_monthly).toLocaleString("en-IN")}` : "Free",
        monthlyPeriod: Number(plan.price_monthly) > 0 ? "/month" : "",
        yearlyPeriod: Number(plan.price_yearly) > 0 ? "/year" : Number(plan.price_monthly) > 0 ? "/month" : "",
        summary: isHosp
          ? plan.plan_type === "multi"
            ? "For multi-branch hospital networks with centralized HIS operations."
            : "For hospitals managing OPD, IPD foundations, diagnostics, and billing."
          : plan.plan_type === "multi"
            ? "For multi-clinic teams needing centralized operations and scale."
            : "For single clinics launching and growing with structured workflows.",
        featured: plan.plan_name.toLowerCase() === "professional" || plan.plan_name.toLowerCase() === "hospital pro",
        features: hospitalHighlights,
        isPaid: Number(plan.price_monthly) > 0,
      };
    });
  }, [apiPlans, pricingEntityTab]);

  const handleChoosePlan = async (plan: PricingCard) => {
    if (!isAuthenticated) {
      const search = new URLSearchParams({ plan_id: String(plan.planId), billing_cycle: billingCycle, source: "pricing", entity_type: plan.targetEntity || "clinic" });
      return navigate(`/signup?${search.toString()}`);
    }
    if (!plan.isPaid) return activatePlan(plan.planId);
    setSelectedPlan(plan);
    setPaymentConfirmOpen(true);
  };

  const syncPricingState = useCallback(() => {
    const container = pricingScrollRef.current;
    if (!container) return;
    const totalPositions = Math.max(1, pricingCards.length - 2);
    setPricingTotalPositions(totalPositions);
    setPricingPosition(Math.min(totalPositions - 1, Math.max(0, Math.round(container.scrollLeft / 340))));
  }, [pricingCards.length]);

  useEffect(() => {
    apiRequest<SubscriptionPlansResponse>("/subscriptionPlans/").then((response) => {
      if (response?.status && Array.isArray(response.result)) setApiPlans(response.result);
    }).catch(() => undefined);
  }, []);

  useEffect(() => {
    let mounted = true;

    void (async () => {
      setDoctorStatesLoading(true);
      try {
        const states = await fetchStates();
        if (!mounted) return;
        setDoctorStates(Array.isArray(states) ? states : []);
      } catch {
        if (mounted) setDoctorStates([]);
      } finally {
        if (mounted) setDoctorStatesLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    if (!doctorStateId || doctorStateId === "all") {
      setDoctorCities([]);
      setDoctorCity("all");
      setDoctorCitiesLoading(false);
      return () => {
        mounted = false;
      };
    }

    void (async () => {
      setDoctorCitiesLoading(true);
      try {
        const cities = await fetchCities(doctorStateId);
        if (!mounted) return;
        const uniqueCities = Array.from(
          new Set(
            (Array.isArray(cities) ? cities : [])
              .map((city: IndiaCity) => String(city?.city_name ?? "").trim())
              .filter(Boolean),
          ),
        ).sort((left, right) => left.localeCompare(right));
        setDoctorCities(uniqueCities);
      } catch {
        if (mounted) setDoctorCities([]);
      } finally {
        if (mounted) setDoctorCitiesLoading(false);
      }
    })();

    return () => {
      mounted = false;
    };
  }, [doctorStateId]);

  useEffect(() => {
    void fetchDoctors();
  }, [fetchDoctors]);

  useEffect(() => {
    if (!consultationForm.selectedDoctorId || !consultationForm.preferredDate) {
      setConsultationSlots([]);
      setConsultationSlotsLoading(false);
      return;
    }
    void (async () => {
      setConsultationSlotsLoading(true);
      const response = await fetch(
        `${API_ROOT}/doctors/marketplace/slots?doctor_id=${encodeURIComponent(consultationForm.selectedDoctorId)}&date=${encodeURIComponent(consultationForm.preferredDate)}`,
      ).catch(() => null);
      if (!response) {
        setConsultationSlotsLoading(false);
        return;
      }
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setConsultationSlotsLoading(false);
        return;
      }
      const slots = Array.isArray(result?.data?.slots)
        ? result.data.slots
            .filter((slot: { available?: boolean; time?: string }) => slot?.available)
            .map((slot: { time?: string }) => String(slot.time || ""))
            .filter(Boolean)
        : [];
      setConsultationSlots(slots);
      setConsultationForm((current) => ({
        ...current,
        preferredTime:
          current.preferredTime && slots.includes(current.preferredTime)
            ? current.preferredTime
            : slots[0] || "",
      }));
      setConsultationSlotsLoading(false);
    })();
  }, [consultationForm.selectedDoctorId, consultationForm.preferredDate]);

  useEffect(() => {
    if (!consultationModalOpen) {
      lastAutoLookupPhoneRef.current = "";
      return;
    }

    const normalizedPhone = normalizeIndianMobileNumber(consultationForm.phoneNumber);
    if (!isValidIndianMobileNumber(normalizedPhone)) {
      lastAutoLookupPhoneRef.current = "";
      return;
    }

    if (consultationLookupLoading || consultationLookupStatus === "found") {
      return;
    }

    if (lastAutoLookupPhoneRef.current === normalizedPhone) {
      return;
    }

    const timer = window.setTimeout(() => {
      lastAutoLookupPhoneRef.current = normalizedPhone;
      void (async () => {
        setConsultationLookupLoading(true);
        try {
          const response = await fetch(
            `${API_ROOT}/doctors/marketplace/patient-lookup?phone=${encodeURIComponent(normalizedPhone)}`,
          );
          const result = await response.json().catch(() => ({}));
          if (!response.ok) {
            throw new Error(result?.message || "Failed to search patient");
          }

          if (result?.found && result?.data) {
            setConsultationForm((current) => ({
              ...current,
              fullName: String(result.data.full_name || current.fullName || ""),
              phoneNumber: String(result.data.phone || normalizedPhone),
              patientFound: true,
            }));
            setConsultationLookupStatus("found");
            if (!token || !isPatientUser) {
              void loadMarketplacePatientWallet(String(result.data.phone || normalizedPhone));
            }
            return;
          }

          setConsultationForm((current) => ({
            ...current,
            phoneNumber: normalizedPhone,
            patientFound: false,
          }));
          setConsultationLookupStatus("not_found");
          setConsultationWalletBalance(0);
        } catch (error) {
          lastAutoLookupPhoneRef.current = "";
          setConsultationLookupStatus("idle");
          toast.error(error instanceof Error ? error.message : "Failed to search patient");
        } finally {
          setConsultationLookupLoading(false);
        }
      })();
    }, 350);

    return () => window.clearTimeout(timer);
  }, [
    consultationForm.phoneNumber,
    consultationLookupStatus,
    consultationModalOpen,
    isPatientUser,
    loadMarketplacePatientWallet,
    consultationLookupLoading,
    token,
  ]);

  useEffect(() => {
    let active = true;

    const loadConsultationWallet = async () => {
      if (!consultationModalOpen || !token || !isPatientUser) {
        if (active) {
          setConsultationWalletBalance(0);
          setConsultationWalletLoading(false);
        }
        return;
      }

      setConsultationWalletLoading(true);
      try {
        const response = await fetch(`${API_ROOT}/wallet/balance`, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result?.success) {
          throw new Error(result?.message || "Failed to load wallet balance");
        }
        if (!active) return;
        setConsultationWalletBalance(Number(result?.data?.balance || 0));
      } catch (error) {
        if (!active) return;
        toast.error(error instanceof Error ? error.message : "Failed to load wallet balance");
      } finally {
        if (active) setConsultationWalletLoading(false);
      }
    };

    void loadConsultationWallet();
    return () => {
      active = false;
    };
  }, [consultationModalOpen, isPatientUser, token]);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 320);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", syncPricingState);
    onScroll();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", syncPricingState);
    };
  }, [syncPricingState]);

  return {
    isAuthenticated,
    billingCycle,
    menuOpen,
    joinModalOpen,
    showScrollTop,
    activatingPlanId,
    selectedPlan,
    paymentConfirmOpen,
    pricingEntityTab,
    setPricingEntityTab,
    pricingCards,
    pricingPosition,
    pricingTotalPositions,
    doctors,
    doctorStates,
    doctorCities,
    doctorSpecialties,
    doctorStatesLoading,
    doctorCitiesLoading,
    doctorSearchQuery,
    doctorStateId,
    doctorCity,
    doctorSpecialty,
    doctorLoading,
    doctorError,
    consultationForm,
    consultationLookupLoading,
    consultationSlots,
    consultationSlotsLoading,
    consultationSubmitting,
    consultationWalletBalance,
    consultationWalletLoading,
    consultationRechargeOpen,
    consultationRechargeAmount,
    consultationRecharging,
    consultationPricingSummary,
    consultationHasInsufficientWallet,
    consultationAvailableTalkMinutes,
    consultationModalOpen,
    selectedConsultationDoctor,
    consultationLookupStatus,
    consultationSuccess,
    pricingScrollRef,
    setBillingCycle,
    setMenuOpen,
    setJoinModalOpen,
    setPaymentConfirmOpen,
    setDoctorSearchQuery,
    setDoctorStateId,
    setDoctorCity,
    setDoctorSpecialty,
    setConsultationForm,
    setConsultationModalOpen,
    setConsultationRechargeOpen,
    setConsultationRechargeAmount,
    closeConsultationSuccess: () =>
      setConsultationSuccess({
        open: false,
        patientName: "",
        phone: "",
        appointmentDate: "",
        appointmentTime: "",
        generatedPassword: null,
      }),
    closeMenu: () => setMenuOpen(false),
    closeJoinModal: () => setJoinModalOpen(false),
    openMenu: () => setMenuOpen(true),
    openJoinModal: () => setJoinModalOpen(true),
    toggleMenu: () => setMenuOpen((currentOpen) => !currentOpen),
    scrollToSection,
    syncPricingState,
    scrollPricingToPosition: (position: number) => {
      pricingScrollRef.current?.scrollTo({ left: Math.max(0, position) * 340, behavior: "smooth" });
      setPricingPosition(position);
    },
    handleSoloDoctorRegistration: () => navigate("/register/solo-doctor"),
    handlePatientRegistration: () => navigate("/register/patient"),
    handleLabRegistration: () => navigate("/register/lab"),
    handleHospitalRegistration: () => { setPricingEntityTab("hospital"); scrollToSection("pricing"); },
    handlePlanRegistration: () => { setPricingEntityTab("clinic"); scrollToSection("pricing"); },
    handlePrimaryAction: () => navigate(isAuthenticated ? "/dashboard" : "/login"),
    handleChoosePlan,
    handleConfirmPaidPlan: () => selectedPlan && activatePlan(selectedPlan.planId),
    fetchDoctors,
    prepareConsultationPatient: async () => {
      const normalizedPhone = normalizeIndianMobileNumber(consultationForm.phoneNumber);
      if (!isValidIndianMobileNumber(normalizedPhone)) {
        return toast.error("Please enter a valid Indian mobile number starting with 6, 7, 8, or 9.");
      }
      if (!consultationForm.fullName.trim()) return toast.error("Patient name is required");
      if (!consultationForm.patientDateOfBirth) return toast.error("Patient date is required");

      try {
        setConsultationLookupLoading(true);
        await prepareMarketplacePatient(
          consultationForm.fullName.trim(),
          normalizedPhone,
          consultationForm.patientDateOfBirth,
        );
        toast.success("New patient registered. You can continue the appointment now.");
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to prepare patient");
      } finally {
        setConsultationLookupLoading(false);
      }
    },
    updateConsultationForm: (
      field:
        | "fullName"
        | "phoneNumber"
        | "patientDateOfBirth"
        | "preferredSpecialty"
        | "symptoms"
        | "preferredDate"
        | "preferredTime",
      value: string,
    ) => {
      if (field === "phoneNumber") {
        setConsultationLookupStatus("idle");
      }
      setConsultationForm((current) => {
        const nextValue = field === "phoneNumber" ? normalizeIndianMobileNumber(value) : value;
        const next = { ...current, [field]: nextValue };

        if (field === "phoneNumber") {
          next.fullName = current.patientFound ? "" : current.fullName;
          next.patientDateOfBirth = "";
          next.patientFound = false;
          setConsultationWalletBalance(0);
          setConsultationPreparedPassword(null);
        }

        if (field === "preferredDate") {
          next.preferredTime = "";
          if (nextValue && nextValue < getTodayYmd()) {
            next.preferredDate = getTodayYmd();
          }
        }

        return next;
      });
    },
    closeConsultationModal: () => {
      setConsultationModalOpen(false);
      setSelectedConsultationDoctor(null);
      setConsultationLookupStatus("idle");
      setConsultationSlots([]);
      setConsultationRechargeOpen(false);
      setConsultationPreparedPassword(null);
      setConsultationForm((current) => ({
        ...current,
        fullName: "",
        phoneNumber: "",
        patientDateOfBirth: "",
        preferredSpecialty: "",
        symptoms: "",
        preferredDate: "",
        preferredTime: "",
        selectedDoctorId: "",
        selectedMode: "video",
        selectedClinicId: "",
        patientFound: false,
      }));
    },
    lookupConsultationPatient: async () => {
      const normalizedPhone = normalizeIndianMobileNumber(consultationForm.phoneNumber);
      if (!isValidIndianMobileNumber(normalizedPhone)) {
        return toast.error("Please enter a valid Indian mobile number starting with 6, 7, 8, or 9.");
      }

      setConsultationLookupLoading(true);
      try {
        const response = await fetch(
          `${API_ROOT}/doctors/marketplace/patient-lookup?phone=${encodeURIComponent(normalizedPhone)}`,
        );
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(result?.message || "Failed to search patient");
        }

        if (result?.found && result?.data) {
          setConsultationForm((current) => ({
            ...current,
            fullName: String(result.data.full_name || current.fullName || ""),
            phoneNumber: String(result.data.phone || normalizedPhone),
            patientFound: true,
          }));
          setConsultationLookupStatus("found");
          if (!token || !isPatientUser) {
            void loadMarketplacePatientWallet(String(result.data.phone || normalizedPhone));
          }
          toast.success("Patient details fetched from existing records.");
          return;
        }

        setConsultationForm((current) => ({
          ...current,
          phoneNumber: normalizedPhone,
          patientFound: false,
        }));
        setConsultationLookupStatus("not_found");
        setConsultationWalletBalance(0);
        toast.info("Patient not found. Please register the patient to continue.");
      } catch (error) {
        setConsultationLookupStatus("idle");
        toast.error(error instanceof Error ? error.message : "Failed to search patient");
      } finally {
        setConsultationLookupLoading(false);
      }
    },
    submitConsultationFromLanding: async () => {
      if (!consultationForm.fullName.trim()) return toast.error("Patient name is required");
      const normalizedPhone = normalizeIndianMobileNumber(consultationForm.phoneNumber);
      if (!isValidIndianMobileNumber(normalizedPhone)) {
        return toast.error("Please enter a valid Indian mobile number starting with 6, 7, 8, or 9.");
      }
      if (!consultationForm.selectedDoctorId) return toast.error("Please select a doctor first");
      if (!consultationForm.preferredDate) return toast.error("Please select appointment date");
      if (consultationForm.preferredDate < getTodayYmd()) {
        return toast.error("Appointment date cannot be in the past. Please choose today or a future date.");
      }
      if (consultationForm.selectedMode === "video" && consultationHasInsufficientWallet) {
        setConsultationRechargeOpen(true);
        toast.error("Please recharge your wallet before booking this video consultation.");
        return;
      }
      setConsultationSubmitting(true);
      try {
        const response = await fetch(`${API_ROOT}/doctors/marketplace/book-consultation`, {
          method: "POST",
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            doctor_id: Number(consultationForm.selectedDoctorId),
            clinic_id: consultationForm.selectedClinicId ? Number(consultationForm.selectedClinicId) : undefined,
            full_name: consultationForm.fullName.trim(),
            phone: normalizedPhone,
            specialization: consultationForm.preferredSpecialty.trim(),
            appointment_date: consultationForm.preferredDate,
            appointment_time: consultationForm.preferredTime || undefined,
            consultation_mode: consultationForm.selectedMode,
            reason:
              consultationForm.symptoms.trim() ||
              consultationForm.preferredSpecialty.trim() ||
              "Consultation",
            notes: consultationForm.selectedMode === "chat" ? "Preferred mode: Chat" : "",
          }),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result?.success) {
          throw new Error(result?.message || "Failed to book consultation");
        }

        const appointment = result?.data?.appointment;
        const generatedPassword =
          typeof result?.data?.login_credentials?.password === "string"
            ? result.data.login_credentials.password
            : consultationPreparedPassword;
        toast.success(
          `Consultation booked for ${consultationForm.fullName} on ${appointment?.appointment_date || consultationForm.preferredDate} at ${appointment?.appointment_time || consultationForm.preferredTime || "first available slot"}.`,
        );
        setConsultationModalOpen(false);
        setSelectedConsultationDoctor(null);
        setConsultationLookupStatus("idle");
        setConsultationSlots([]);
        setConsultationSuccess({
          open: true,
          patientName: consultationForm.fullName,
          phone: normalizedPhone,
          appointmentDate: String(appointment?.appointment_date || consultationForm.preferredDate || ""),
          appointmentTime: String(appointment?.appointment_time || consultationForm.preferredTime || ""),
          generatedPassword,
        });
        setConsultationForm({
          fullName: "",
          phoneNumber: "",
          patientDateOfBirth: "",
          preferredSpecialty: "",
          symptoms: "",
          preferredDate: "",
          preferredTime: "",
          selectedDoctorId: "",
          selectedMode: "video",
          selectedClinicId: "",
          patientFound: false,
        });
        setConsultationPreparedPassword(null);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to book consultation");
      } finally {
        setConsultationSubmitting(false);
      }
    },
    rechargeConsultationWallet: async () => {
      try {
        setConsultationRecharging(true);
        const normalizedPhone = normalizeIndianMobileNumber(consultationForm.phoneNumber);
        const isMarketplaceExistingPatientRecharge =
          isValidIndianMobileNumber(normalizedPhone) &&
          consultationForm.patientFound &&
          (!token || !isPatientUser);

        if (!Number.isFinite(Number(consultationRechargeAmount)) || Number(consultationRechargeAmount) <= 0) {
          return toast.error("Valid recharge amount is required.");
        }

        if (!isMarketplaceExistingPatientRecharge && (!token || !isPatientUser)) {
          return toast.error("Please login as patient to recharge wallet.");
        }

        const rechargeCustomer = {
          amount: Number(consultationRechargeAmount),
          patientName: consultationForm.fullName || user?.full_name,
          patientEmail: user?.email,
          patientPhone: normalizedPhone || user?.phone,
          onSuccess: async ({ balance }: { balance: number }) => {
            setConsultationWalletBalance(balance);
            setConsultationRechargeOpen(false);
            toast.success("Wallet recharged successfully.");
          },
        };

        if (isMarketplaceExistingPatientRecharge) {
          await startMarketplaceWalletRecharge({
            ...rechargeCustomer,
            phone: normalizedPhone,
          });
        } else {
          await startPatientWalletRecharge({
            ...rechargeCustomer,
            token: token as string,
          });
        }
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to recharge wallet");
      } finally {
        setConsultationRecharging(false);
      }
    },
    handleDoctorAction: (doctor: LandingDoctor, mode: "video" | "chat") => {
      setSelectedConsultationDoctor(doctor);
      setConsultationLookupStatus("idle");
      setConsultationSlots([]);
      setConsultationPreparedPassword(null);
      setConsultationForm({
        fullName: "",
        phoneNumber: "",
        patientDateOfBirth: "",
        preferredSpecialty: doctor.specialization,
        symptoms: "",
        preferredDate: "",
        preferredTime: "",
        selectedDoctorId: doctor.id,
        selectedClinicId: doctor.clinicId,
        selectedMode: mode,
        patientFound: false,
      });
      setConsultationModalOpen(true);

      // Booking entry stays isolated here, so we can swap modal -> real route later
      // without changing `DoctorCard` or the doctor listing components.
      toast.info(`${mode === "video" ? "Video" : "Chat"} consultation started for ${doctor.fullName}.`);
    },
  };
}
