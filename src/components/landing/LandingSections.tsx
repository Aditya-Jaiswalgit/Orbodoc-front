import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, BadgeCheck, BarChart3, BellRing, Check, CheckCircle2, ChevronLeft, ChevronRight, ChevronUp, Copy, FilterX, FlaskConical, House, KeyRound, Mail, MapPin, MessageSquareText, Phone, Search, Send, Sparkles, Stethoscope, Tag, Video, WalletCards, X } from "lucide-react";
import { ConsultationBookingModal } from "@/components/landing/ConsultationBookingModal";
import { LabTestBookingModal } from "@/components/landing/LabTestBookingModal";
import { API_ROOT } from "@/config/api";
import { dashboardMetrics, featureCards, heroHighlights, navItems, symptomSearchPopularTerms } from "@/constants/landing";
import { DoctorSearchSection, SearchableDropdown, type LandingDoctor } from "@/components/landing/doctorSearch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fetchDiseaseLabDiscovery, type LandingDiscoveryClinic, type LandingDiscoveryTest } from "@/services/api/landingService";
import { fetchCities, fetchStates } from "@/services/api/auth/signupService";
import { toast } from "sonner";
import { apiRequest } from "@/services/api/client";
import type { PricingCard } from "@/types/landing";
import type { IndiaCity, IndiaState } from "@/types/auth/signup";
import {
  isTenDigitPhone,
  normalizePhoneInput,
} from "@/utils/phoneValidation";

type SelectedDiscoveryClinic = LandingDiscoveryClinic & {
  selectedTestMapping: LandingDiscoveryClinic["tests"][number] | null;
};

type SavedCollectionAddress = {
  address: string;
  city: string;
  state: string;
  postalCode: string;
};

const LANDING_LAB_CLINICS_PER_PAGE = 5;

function ContactFooterIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  );
}

const normalizeLocationValue = (value: string) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

const getLandingLocationLabel = (value: string | null | undefined) => {
  const label = String(value || "").trim();
  return label && !/^\d+$/.test(label) ? label : "";
};

export function LandingHero() {
  const builtFor = [
    {
      title: "Clinics & Hospitals",
      description: "Manage single clinics, multi-branch clinics, and full hospital workflows from one platform.",
      icon: House,
      image: "/images/landing/built-for-clinics.jpg",
      imageAlt: "Doctor standing in a bright modern clinic",
    },
    {
      title: "Independent Doctors",
      description: "Connect with patients through secure video consultations, appointments, and digital care.",
      icon: Stethoscope,
      image: "/images/landing/built-for-independent-doctors-video-consultation.png",
      imageAlt: "Independent doctor consulting a patient through a live video call",
    },
    {
      title: "Diagnostic Labs",
      description: "Find and book lab tests in your city by symptom, disease, or test name.",
      icon: FlaskConical,
      image: "/images/landing/built-for-labs.jpg",
      imageAlt: "Diagnostic laboratory technician examining a sample",
    },
    {
      title: "Patients & Care Teams",
      description: "Clear communication and coordinated experiences across the care journey.",
      icon: BadgeCheck,
      image: "/images/landing/built-for-care-teams.jpg",
      imageAlt: "Nurse reviewing care information with a patient",
    },
  ] as const;

  return (
    <section id="home" className="relative box-border w-full min-w-0 max-w-full overflow-hidden bg-[#f4fbfa] p-0">
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 -top-20 h-[30rem] w-[30rem] rounded-full bg-[#62dbc5]/20 blur-[100px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-32 top-10 h-[34rem] w-[34rem] rounded-full bg-[#8bc9ed]/20 blur-[110px]" />
      <div aria-hidden="true" className="pointer-events-none absolute bottom-0 left-1/2 h-64 w-[42rem] -translate-x-1/2 rounded-full bg-white/80 blur-[90px]" />

      <div className="landing-page-gutter landing-hero-shell app-wide-container relative pb-8 pt-8 sm:pb-10 sm:pt-10 lg:pb-12 lg:pt-12 2xl:pb-16 2xl:pt-14">
        <div className="landing-hero-card-grid mx-auto grid max-w-[1400px] justify-items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:gap-5" aria-label="Who OrboDoc is built for">
          {builtFor.map((feature) => {
            return (
              <article
                key={feature.title}
                className="landing-hero-audience-card group relative isolate w-full max-w-[336px] justify-self-center overflow-hidden rounded-[24px] border border-white/80 bg-white/95 shadow-[0_16px_38px_-18px_rgba(15,55,60,0.3)] transition duration-500 hover:-translate-y-2 hover:shadow-[0_24px_50px_-20px_rgba(15,118,110,0.36)]"
              >
                <div className="landing-hero-card-media aspect-[5/7] overflow-hidden bg-[#e7f2f0]">
                  <img
                    src={feature.image}
                    alt={feature.imageAlt}
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.025]"
                  />
                </div>
                <div className="landing-hero-card-copy min-h-[145px] border-t border-[#e4efed] bg-white p-4 sm:p-5">
                  <h2 className="text-lg font-extrabold leading-6 tracking-[-0.025em] text-[#14263b]">{feature.title}</h2>
                  <p className="mt-2 text-[13px] leading-5 text-[#65758a]">{feature.description}</p>
                </div>
              </article>
            );
          })}
        </div>

        <div className="landing-hero-bottom-cta relative mx-auto mt-7 flex max-w-3xl flex-col items-center justify-between gap-4 rounded-[26px] border border-white/80 bg-white/70 p-3 pl-4 text-center shadow-[0_16px_45px_-18px_rgba(15,80,75,0.3)] backdrop-blur-xl sm:flex-row sm:rounded-full sm:pl-3 sm:text-left">
          <div className="relative flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#daf5ef] text-[#0f766e]">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#0f766e]">Built For Modern Care</p>
              <p className="mt-0.5 text-sm font-semibold text-[#29464e]">One connected platform for every care setting.</p>
            </div>
          </div>
          <a href="#pricing" className="group relative inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#0f766e] px-6 py-3 text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(15,118,110,0.28)] transition duration-300 hover:-translate-y-0.5 hover:bg-[#0b645d] hover:shadow-[0_14px_30px_rgba(15,118,110,0.36)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]/40 focus-visible:ring-offset-2 sm:w-auto sm:rounded-full">
            Get Started <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </a>
        </div>
      </div>
    </section>
  );
}

export function LandingFeatures() {
  return (
    <section id="features" className="px-4 py-14 sm:px-5 sm:py-20 md:px-8 lg:px-10">
      <div className="app-wide-container">
        <div className="mx-auto max-w-3xl text-center">
          <div className="text-xs font-bold uppercase text-[#0f766e] sm:text-sm">Key Features</div>
          <h2 className="mt-4 text-[clamp(1.75rem,7vw,3rem)] font-extrabold leading-tight text-[#0f172a]">One smart healthcare system for your complete care journey</h2>
          <p className="mt-4 text-sm leading-7 text-[#4e6470] sm:text-base sm:leading-8">OrbodoC brings appointments, patient records, video consultations, lab workflows, pharmacy, billing, custom roles, reports, and smart notifications together in one secure and easy-to-manage platform.</p>
        </div>
        <div className="mt-10 grid items-stretch gap-5 md:grid-cols-2 xl:grid-cols-4">
          {featureCards.map((feature) => (
            <Link
              key={feature.slug}
              to={`/features/${feature.slug}`}
              aria-label={`Learn more about ${feature.title}`}
              className="group block h-full rounded-[30px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]/50 focus-visible:ring-offset-4"
            >
              <article className="flex h-full flex-col rounded-[30px] border border-[#dbe9e7] bg-white p-6 text-left shadow-[0_22px_55px_rgba(15,23,42,0.06)]">
                <div className="landing-card-media grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#dff6f3] text-[#0f766e]">
                  <feature.icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 min-h-14 text-xl font-bold leading-7 text-[#0f172a]">
                  {feature.title}
                </h3>
                <p className="mt-2 flex-1 text-justify text-sm leading-6 text-[#526874]">
                  {feature.description}
                </p>
                <span className="mt-5 inline-flex items-center gap-2 text-sm font-extrabold text-[#0f766e]">
                  Explore feature
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </article>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export function LandingSymptomSearch() {
  const [query, setQuery] = useState("");
  const [stateId, setStateId] = useState("all");
  const [city, setCity] = useState("all");
  const [selectedTestId, setSelectedTestId] = useState<number | null>(null);
  const [states, setStates] = useState<IndiaState[]>([]);
  const [cities, setCities] = useState<IndiaCity[]>([]);
  const [statesLoading, setStatesLoading] = useState(false);
  const [citiesLoading, setCitiesLoading] = useState(false);
  const [discoveryLoading, setDiscoveryLoading] = useState(false);
  const [discoveryError, setDiscoveryError] = useState("");
  const [visibleTests, setVisibleTests] = useState<LandingDiscoveryTest[]>([]);
  const [visibleClinics, setVisibleClinics] = useState<LandingDiscoveryClinic[]>([]);
  const [clinicResultsPage, setClinicResultsPage] = useState(1);
  const [labBookingModalOpen, setLabBookingModalOpen] = useState(false);
  const [selectedLabClinic, setSelectedLabClinic] = useState<SelectedDiscoveryClinic | null>(null);
  const [labLookupStatus, setLabLookupStatus] = useState<"idle" | "found" | "not_found">("idle");
  const [labLookupLoading, setLabLookupLoading] = useState(false);
  const [labBookingSlots, setLabBookingSlots] = useState<string[]>([]);
  const [labBookingSlotsLoading, setLabBookingSlotsLoading] = useState(false);
  const [labLocationLoading, setLabLocationLoading] = useState(false);
  const [labAddressError, setLabAddressError] = useState("");
  const [labSavedAddress, setLabSavedAddress] = useState<SavedCollectionAddress | null>(null);
  const [collectionCities, setCollectionCities] = useState<IndiaCity[]>([]);
  const [collectionCitiesLoading, setCollectionCitiesLoading] = useState(false);
  const [labBookingSubmitting, setLabBookingSubmitting] = useState(false);
  const [labBookingForm, setLabBookingForm] = useState({
    fullName: "",
    phoneNumber: "",
    email: "",
    preferredDate: "",
    preferredTime: "",
    sampleType: "center_visit",
    addressSource: "",
    collectionStateId: "",
    collectionAddress: "",
    collectionCity: "",
    collectionState: "",
    latitude: "",
    longitude: "",
    notes: "",
    patientFound: false,
  });
  const [labBookingSuccess, setLabBookingSuccess] = useState({
    open: false,
    patientName: "",
    phone: "",
    clinicName: "",
    testName: "",
    generatedPassword: null as string | null,
  });
  const [labPasswordCopied, setLabPasswordCopied] = useState(false);

  const normalizedQuery = query.trim().toLowerCase();
  const selectedStateName = useMemo(
    () => states.find((item) => String(item.id) === stateId)?.state_name || "",
    [stateId, states],
  );
  const selectedTest = useMemo(
    () => visibleTests.find((item) => item.id === selectedTestId) || null,
    [selectedTestId, visibleTests],
  );
  const selectedTestClinics = useMemo<SelectedDiscoveryClinic[]>(() => {
    if (!selectedTestId) return [];
    return visibleClinics
      .map((clinic) => ({
        ...clinic,
        selectedTestMapping: clinic.tests.find((item) => item.lab_test_id === selectedTestId) || null,
      }))
      .filter((clinic) => clinic.selectedTestMapping);
  }, [selectedTestId, visibleClinics]);
  const clinicResultsTotalPages = Math.max(
    1,
    Math.ceil(selectedTestClinics.length / LANDING_LAB_CLINICS_PER_PAGE),
  );
  const paginatedTestClinics = useMemo(
    () =>
      selectedTestClinics.slice(
        (clinicResultsPage - 1) * LANDING_LAB_CLINICS_PER_PAGE,
        clinicResultsPage * LANDING_LAB_CLINICS_PER_PAGE,
      ),
    [clinicResultsPage, selectedTestClinics],
  );

  useEffect(() => {
    setClinicResultsPage(1);
  }, [selectedTestId, normalizedQuery, stateId, city]);

  useEffect(() => {
    setClinicResultsPage((current) =>
      Math.min(Math.max(1, current), clinicResultsTotalPages),
    );
  }, [clinicResultsTotalPages]);
  const homeCollectionAllowedForAddress = useMemo(() => {
    if (labBookingForm.sampleType !== "home_collection") return true;
    if (!selectedLabClinic?.city || !selectedLabClinic?.state) return false;
    if (!labBookingForm.collectionCity.trim() || !labBookingForm.collectionState.trim()) return false;
    return (
      normalizeLocationValue(labBookingForm.collectionCity) === normalizeLocationValue(selectedLabClinic.city) &&
      normalizeLocationValue(labBookingForm.collectionState) === normalizeLocationValue(selectedLabClinic.state)
    );
  }, [labBookingForm.collectionCity, labBookingForm.collectionState, labBookingForm.sampleType, selectedLabClinic?.city, selectedLabClinic?.state]);
  const homeCollectionCoverageMessage = useMemo(() => {
    if (labBookingForm.sampleType !== "home_collection" || !selectedLabClinic?.city || !selectedLabClinic?.state) {
      return "";
    }
    if (!labBookingForm.collectionCity.trim() || !labBookingForm.collectionState.trim()) {
      return `Home collection is only available within ${selectedLabClinic.city}, ${selectedLabClinic.state}.`;
    }
    return homeCollectionAllowedForAddress
      ? `Home collection available within ${selectedLabClinic.city}, ${selectedLabClinic.state}.`
      : `Home collection is only available within ${selectedLabClinic.city}, ${selectedLabClinic.state}.`;
  }, [homeCollectionAllowedForAddress, labBookingForm.collectionCity, labBookingForm.collectionState, labBookingForm.sampleType, selectedLabClinic?.city, selectedLabClinic?.state]);
  const hasActiveSearch = normalizedQuery.length >= 2;

  useEffect(() => {
    if (!selectedLabClinic) return;

    const rawState = String(selectedLabClinic.state || "").trim();
    const rawCity = String(selectedLabClinic.city || "").trim();
    const stateIsId = /^\d+$/.test(rawState);
    const cityIsId = /^\d+$/.test(rawCity);
    if (!stateIsId && !cityIsId) return;

    let active = true;
    const resolveClinicLocation = async () => {
      try {
        const stateRows = states.length ? states : await fetchStates();
        const cityRows = stateIsId ? await fetchCities(rawState) : [];
        if (!active) return;

        const resolvedState =
          stateRows.find((item) => String(item.id) === rawState)?.state_name ||
          rawState;
        const resolvedCity =
          cityRows.find((item) => String(item.id) === rawCity)?.city_name ||
          rawCity;

        setSelectedLabClinic((current) =>
          current && current.clinic_id === selectedLabClinic.clinic_id
            ? {
                ...current,
                state: resolvedState,
                city: resolvedCity,
              }
            : current,
        );
      } catch {
        // The backend normally returns names; keep its values if location lookup fails.
      }
    };

    void resolveClinicLocation();
    return () => {
      active = false;
    };
  }, [selectedLabClinic, states]);

  const handleBookTest = (clinic: SelectedDiscoveryClinic) => {
    if (!clinic.selectedTestMapping) return;
    setSelectedLabClinic(clinic);
    setLabLookupStatus("idle");
    setLabBookingForm({
      fullName: "",
      phoneNumber: "",
      email: "",
      preferredDate: "",
      preferredTime: "",
      sampleType: "center_visit",
      addressSource: "",
      collectionStateId: "",
      collectionAddress: "",
      collectionCity: "",
      collectionState: "",
      latitude: "",
      longitude: "",
      notes: "",
      patientFound: false,
    });
    setLabSavedAddress(null);
    setLabBookingSlots([]);
    setLabBookingModalOpen(true);
  };

  const closeLabBookingModal = () => {
    setLabBookingModalOpen(false);
    setSelectedLabClinic(null);
    setLabLookupStatus("idle");
    setLabBookingForm({
      fullName: "",
      phoneNumber: "",
      email: "",
      preferredDate: "",
      preferredTime: "",
      sampleType: "center_visit",
      addressSource: "",
      collectionStateId: "",
      collectionAddress: "",
      collectionCity: "",
      collectionState: "",
      latitude: "",
      longitude: "",
      notes: "",
      patientFound: false,
    });
    setLabSavedAddress(null);
    setLabBookingSlots([]);
  };

  const updateLabBookingForm = (
    field:
      | "fullName"
      | "phoneNumber"
      | "email"
      | "preferredDate"
      | "preferredTime"
      | "sampleType"
      | "addressSource"
      | "collectionStateId"
      | "collectionAddress"
      | "collectionCity"
      | "collectionState"
      | "notes",
    value: string,
  ) => {
    if (field === "phoneNumber") {
      setLabLookupStatus("idle");
    }
    if (field === "preferredDate") {
      setLabBookingSlots([]);
    }
    if (field === "addressSource") {
      setLabAddressError("");
    }
    setLabBookingForm((current) => {
      const next = { ...current, [field]: value };
      if (field === "phoneNumber") {
        next.fullName = current.patientFound ? "" : current.fullName;
        next.email = current.patientFound ? "" : current.email;
        next.patientFound = false;
      }
      if (field === "preferredDate") {
        next.preferredTime = "";
      }
      if (field === "sampleType" && value !== "home_collection") {
        next.addressSource = "";
        next.collectionStateId = "";
        next.collectionAddress = "";
        next.collectionCity = "";
        next.collectionState = "";
        next.latitude = "";
        next.longitude = "";
      }
      if (field === "collectionStateId") {
        next.collectionCity = "";
        const selectedState = states.find((item) => String(item.id) === value);
        next.collectionState = selectedState?.state_name || "";
      }
      return next;
    });
  };

  const lookupLabBookingPatient = async () => {
    const normalizedPhone = normalizePhoneInput(labBookingForm.phoneNumber);
    if (!isTenDigitPhone(normalizedPhone)) return;

    setLabLookupLoading(true);
    try {
      const response = await fetch(`${API_ROOT}/public/labs/patient-lookup?phone=${encodeURIComponent(normalizedPhone)}`);
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to search patient");
      }

      if (result?.data?.found && result?.data?.data) {
        const patient = result.data.data as {
          full_name?: string;
          phone?: string;
          email?: string;
        };
        setLabBookingForm((current) => ({
          ...current,
          fullName: String(patient.full_name || current.fullName || ""),
          phoneNumber: String(patient.phone || normalizedPhone),
          email: String(patient.email || current.email || ""),
          patientFound: true,
        }));
        setLabSavedAddress({
        address: String((patient as { address?: string }).address || ""),
        city: String((patient as { city?: string }).city || ""),
        state: String((patient as { state?: string }).state || ""),
        postalCode: "",
      });
        setLabLookupStatus("found");
        toast.success("Patient details fetched from existing records.");
        return;
      }

      setLabBookingForm((current) => ({
        ...current,
        phoneNumber: normalizedPhone,
        patientFound: false,
      }));
      setLabSavedAddress(null);
      setLabLookupStatus("not_found");
      toast.info("Patient not found. Please continue to register here.");
    } catch (error) {
      setLabLookupStatus("idle");
      toast.error(error instanceof Error ? error.message : "Failed to search patient");
    } finally {
      setLabLookupLoading(false);
    }
  };

  const useSavedCollectionAddress = () => {
    setLabLocationLoading(true);
    setLabAddressError("");
    window.setTimeout(() => {
      if (!labSavedAddress) {
        setLabLocationLoading(false);
        setLabAddressError("Saved address not found. Please add new address.");
        return;
      }
      setLabBookingForm((current) => ({
        ...current,
        addressSource: "saved_address",
        collectionAddress: labSavedAddress.address,
        collectionCity: labSavedAddress.city,
        collectionState: labSavedAddress.state,
        collectionStateId: "",
        latitude: "",
        longitude: "",
      }));
      setLabLocationLoading(false);
    }, 500);
  };

  const useCurrentLocationForCollection = async () => {
    if (!navigator.geolocation) {
      setLabAddressError("Unable to fetch location. Please try manual address or enable location access.");
      return;
    }

    setLabLocationLoading(true);
    setLabAddressError("");
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0,
        });
      });

      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(String(latitude))}&lon=${encodeURIComponent(String(longitude))}`,
      );
      const result = await response.json().catch(() => ({}));
      const address = result?.address || {};
      const formattedAddress = String(
        result?.display_name ||
          [
            address?.road,
            address?.suburb,
            address?.city || address?.town || address?.village,
            address?.state,
            address?.postcode,
          ]
            .filter(Boolean)
            .join(", "),
      );

      setLabBookingForm((current) => ({
        ...current,
        addressSource: "current_location",
        collectionAddress: formattedAddress,
        collectionCity: String(address?.city || address?.town || address?.village || ""),
        collectionState: String(address?.state || ""),
        collectionStateId: "",
        latitude: String(latitude),
        longitude: String(longitude),
      }));
    } catch (error) {
      setLabAddressError("Unable to fetch location. Please try manual address or enable location access.");
    } finally {
      setLabLocationLoading(false);
    }
  };

  const submitLabBooking = async () => {
    if (!selectedLabClinic?.selectedTestMapping) return;
    if (!labBookingForm.fullName.trim()) return toast.error("Patient name is required");
    const normalizedPhone = normalizePhoneInput(labBookingForm.phoneNumber);
    if (!isTenDigitPhone(normalizedPhone)) return;
    if (!labBookingForm.preferredDate) return toast.error("Please select test date");
    if (!labBookingForm.preferredTime) return toast.error("Please select time slot");
    if (!labBookingForm.sampleType) return toast.error("Please select sample collection type");
    if (labBookingForm.sampleType === "home_collection") {
      if (!labBookingForm.collectionAddress.trim()) return toast.error("Please enter collection address");
      if (!labBookingForm.collectionCity.trim() || !labBookingForm.collectionState.trim()) {
        return toast.error("Please enter collection city and state");
      }
      if (!homeCollectionAllowedForAddress) {
        return toast.error(homeCollectionCoverageMessage || "Home collection is not available for this address");
      }
    }

    setLabBookingSubmitting(true);
    try {
      const response = await fetch(`${API_ROOT}/public/labs/book-test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clinic_id: selectedLabClinic.clinic_id,
          lab_test_id: selectedLabClinic.selectedTestMapping.lab_test_id,
          full_name: labBookingForm.fullName.trim(),
          phone: normalizedPhone,
          email: labBookingForm.email.trim(),
          preferred_date: labBookingForm.sampleType === "center_visit" ? labBookingForm.preferredDate || undefined : undefined,
          preferred_time: labBookingForm.sampleType === "center_visit" ? labBookingForm.preferredTime || undefined : undefined,
          sample_type: labBookingForm.sampleType,
          collection_type: labBookingForm.sampleType,
          collection_address: labBookingForm.sampleType === "home_collection" ? labBookingForm.collectionAddress.trim() : undefined,
          collection_city: labBookingForm.sampleType === "home_collection" ? labBookingForm.collectionCity.trim() : undefined,
          collection_state: labBookingForm.sampleType === "home_collection" ? labBookingForm.collectionState.trim() : undefined,
          latitude: labBookingForm.sampleType === "home_collection" ? labBookingForm.latitude || undefined : undefined,
          longitude: labBookingForm.sampleType === "home_collection" ? labBookingForm.longitude || undefined : undefined,
          collection_date: labBookingForm.sampleType === "home_collection" ? labBookingForm.preferredDate || undefined : undefined,
          collection_time: labBookingForm.sampleType === "home_collection" ? labBookingForm.preferredTime || undefined : undefined,
          notes: labBookingForm.notes.trim(),
          home_collection: labBookingForm.sampleType === "home_collection" ? 1 : 0,
          city: selectedLabClinic.city || "",
          state: selectedLabClinic.state || "",
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to book lab test");
      }

      const data = result?.data || {};
      const bookedClinic = data?.clinic
        ? {
            id: Number(data.clinic.id || selectedLabClinic.clinic_id),
            name: String(data.clinic.name || selectedLabClinic.clinic_name),
            is_primary: 0,
          }
        : null;

      if (bookedClinic?.id) {
        const existingClinics = (() => {
          try {
            const raw = sessionStorage.getItem("clinics");
            return raw ? JSON.parse(raw) : [];
          } catch {
            return [];
          }
        })();

        const nextClinics = Array.isArray(existingClinics)
          ? existingClinics.some((clinic: { id?: number | string }) => Number(clinic?.id) === bookedClinic.id)
            ? existingClinics
            : [...existingClinics, bookedClinic]
          : [bookedClinic];

        sessionStorage.setItem("clinics", JSON.stringify(nextClinics));

        try {
          const rawUser = sessionStorage.getItem("user");
          if (rawUser) {
            const parsedUser = JSON.parse(rawUser);
            const nextUser = {
              ...parsedUser,
              clinics: nextClinics,
            };
            sessionStorage.setItem("user", JSON.stringify(nextUser));
          }
        } catch {
          // ignore session sync errors
        }
      }

      closeLabBookingModal();
      setLabBookingSuccess({
        open: true,
        patientName: data?.patient?.full_name || labBookingForm.fullName,
        phone: data?.patient?.phone || normalizedPhone,
        clinicName: data?.clinic?.name || selectedLabClinic.clinic_name,
        testName: data?.lab_test?.test_name || selectedLabClinic.selectedTestMapping.test_name,
        generatedPassword: data?.login_credentials?.password || null,
      });
      toast.success("Lab test booked successfully.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to book lab test");
    } finally {
      setLabBookingSubmitting(false);
    }
  };

  useEffect(() => {
    if (labBookingForm.sampleType !== "home_collection") return;
    if (labBookingForm.addressSource === "saved_address") {
      useSavedCollectionAddress();
      return;
    }
    if (labBookingForm.addressSource === "current_location") {
      void useCurrentLocationForCollection();
      return;
    }
    if (labBookingForm.addressSource === "manual") {
      setLabBookingForm((current) => ({
        ...current,
        collectionStateId: "",
        collectionAddress: "",
        collectionCity: "",
        collectionState: "",
        latitude: "",
        longitude: "",
      }));
      setCollectionCities([]);
      setLabAddressError("");
    }
  }, [labBookingForm.addressSource, labBookingForm.sampleType]);

  useEffect(() => {
    let active = true;

    if (labBookingForm.addressSource !== "manual" || !labBookingForm.collectionStateId) {
      setCollectionCities([]);
      setCollectionCitiesLoading(false);
      return () => {
        active = false;
      };
    }

    const loadCollectionCities = async () => {
      setCollectionCitiesLoading(true);
      try {
        const rows = await fetchCities(labBookingForm.collectionStateId);
        if (active) setCollectionCities(rows);
      } catch (error) {
        if (active) {
          setCollectionCities([]);
          toast.error(error instanceof Error ? error.message : "Failed to load cities");
        }
      } finally {
        if (active) setCollectionCitiesLoading(false);
      }
    };

    void loadCollectionCities();

    return () => {
      active = false;
    };
  }, [labBookingForm.addressSource, labBookingForm.collectionStateId]);

  useEffect(() => {
    let active = true;

    if (!labBookingModalOpen || !selectedLabClinic?.clinic_id || !labBookingForm.preferredDate) {
      setLabBookingSlots([]);
      setLabBookingSlotsLoading(false);
      return () => {
        active = false;
      };
    }

    const loadLabSlots = async () => {
      setLabBookingSlotsLoading(true);
      try {
        const response = await fetch(
          `${API_ROOT}/public/labs/slots?clinic_id=${encodeURIComponent(selectedLabClinic.clinic_id)}&date=${encodeURIComponent(labBookingForm.preferredDate)}`,
        );
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result?.success) {
          throw new Error(result?.message || "Failed to load lab slots");
        }

        const slots = Array.isArray(result?.data?.slots)
          ? result.data.slots
              .filter((slot: { available?: boolean; time?: string }) => slot?.available)
              .map((slot: { time?: string }) => String(slot.time || ""))
              .filter(Boolean)
          : [];

        if (!active) return;
        setLabBookingSlots(slots);
        setLabBookingForm((current) => ({
          ...current,
          preferredTime:
            current.preferredTime && slots.includes(current.preferredTime)
              ? current.preferredTime
              : slots[0] || "",
        }));
      } catch (error) {
        if (!active) return;
        setLabBookingSlots([]);
        setLabBookingForm((current) => ({ ...current, preferredTime: "" }));
        toast.error(error instanceof Error ? error.message : "Failed to load lab slots");
      } finally {
        if (active) setLabBookingSlotsLoading(false);
      }
    };

    void loadLabSlots();

    return () => {
      active = false;
    };
  }, [labBookingModalOpen, labBookingForm.preferredDate, selectedLabClinic?.clinic_id]);

  const copyLabBookingPassword = async () => {
    if (!labBookingSuccess.generatedPassword) return;
    try {
      await navigator.clipboard.writeText(labBookingSuccess.generatedPassword);
      setLabPasswordCopied(true);
      toast.success("Password copied");
      window.setTimeout(() => setLabPasswordCopied(false), 1500);
    } catch {
      toast.error("Failed to copy password");
    }
  };

  useEffect(() => {
    let active = true;

    const loadStates = async () => {
      setStatesLoading(true);
      try {
        const rows = await fetchStates();
        if (active) setStates(rows);
      } catch (error) {
        console.error("Error loading landing states:", error);
      } finally {
        if (active) setStatesLoading(false);
      }
    };

    void loadStates();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    if (stateId === "all") {
      setCities([]);
      setCity("all");
      return () => {
        active = false;
      };
    }

    const loadCities = async () => {
      setCitiesLoading(true);
      try {
        const rows = await fetchCities(stateId);
        if (active) setCities(rows);
      } catch (error) {
        console.error("Error loading landing cities:", error);
      } finally {
        if (active) setCitiesLoading(false);
      }
    };

    setCity("all");
    void loadCities();

    return () => {
      active = false;
    };
  }, [stateId]);

  useEffect(() => {
    const searchValue = normalizedQuery.trim();

    if (searchValue.length < 2) {
      setVisibleTests([]);
      setVisibleClinics([]);
      setSelectedTestId(null);
      setDiscoveryError("");
      setDiscoveryLoading(false);
      return;
    }

    let active = true;

    const timer = window.setTimeout(async () => {
      setDiscoveryLoading(true);
      setDiscoveryError("");

      try {
        const result = await fetchDiseaseLabDiscovery({
          query: searchValue,
          state: stateId === "all" ? "" : selectedStateName,
          city: city === "all" ? "" : city,
        });

        if (!active) return;
        setVisibleTests(result.recommendedTests || []);
        setVisibleClinics(result.clinics || []);
        setSelectedTestId((current) =>
          (result.recommendedTests || []).some((item) => item.id === current)
            ? current
            : null,
        );
      } catch (error) {
        if (!active) return;
        setVisibleTests([]);
        setVisibleClinics([]);
        setSelectedTestId(null);
        setDiscoveryError(error instanceof Error ? error.message : "Failed to fetch search results");
      } finally {
        if (active) setDiscoveryLoading(false);
      }
    }, 350);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [city, normalizedQuery, selectedStateName, stateId]);

  return (
    <section id="symptom-search" className="px-4 py-8 sm:px-5 sm:py-10 md:px-8 md:py-12 lg:px-10">
      <div className="app-wide-container">
        <div id="symptom-search" className="relative isolate overflow-hidden rounded-[28px] border border-[#cfe8e2] bg-[#f4fbfa] p-4 shadow-[0_24px_70px_rgba(15,118,110,0.08)] sm:p-6 lg:p-8">
          <img
            src="/images/landing/lab-test-discovery.png"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 -z-20 h-full w-full object-cover object-[center_20%]"
            loading="lazy"
            decoding="async"
          />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(249,255,254,0.99)_0%,rgba(244,251,250,0.96)_52%,rgba(244,251,250,0.35)_100%)]" />

          <div className="lg:max-w-[72%]">
            <div>
              <div className="inline-flex items-center rounded-full border border-[#bfe3db] bg-white/90 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-[#0f766e]">
                <Stethoscope className="mr-2 h-4 w-4" />
                Lab Test Discovery
              </div>
              <h2 className="mt-3 text-2xl font-extrabold leading-tight text-[#0f766e] sm:text-3xl lg:text-[2.4rem]">
                Search symptoms. Pick a test. Compare Test Prices.
              </h2>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_48px] gap-2 sm:mt-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(220px,0.75fr)_minmax(220px,0.75fr)_48px]">
            <div className="col-span-3 lg:col-span-1">
              <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6a8088]" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search symptoms, disease, test name or code"
                className="h-12 rounded-xl border-[#bfe3db] bg-white pl-10 pr-10 text-xs shadow-sm sm:text-sm"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setSelectedTestId(null);
                    setVisibleTests([]);
                    setVisibleClinics([]);
                    setDiscoveryError("");
                  }}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#6a8088] transition hover:bg-[#eef7f5] hover:text-[#0f766e]"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
              </div>
            </div>
            <SearchableDropdown value={stateId} onChange={(value) => { setStateId(value); setCity("all"); }} icon={MapPin} disabled={statesLoading} placeholder={statesLoading ? "Loading states..." : "Select state"} searchPlaceholder="Search state..." options={[{ value: "all", label: "All states" }, ...states.map((item) => ({ value: String(item.id), label: item.state_name }))]} />
            <SearchableDropdown value={city} onChange={setCity} icon={MapPin} disabled={stateId !== "all" && citiesLoading} placeholder={stateId === "all" ? "All cities" : citiesLoading ? "Loading cities..." : "Select city"} searchPlaceholder="Search city..." options={[{ value: "all", label: "All cities" }, ...cities.map((item) => ({ value: item.city_name, label: item.city_name }))]} />
            <button type="button" title="Clear lab filters" aria-label="Clear lab test filters" disabled={!query && stateId === "all" && city === "all"} onClick={() => { setQuery(""); setStateId("all"); setCity("all"); setSelectedTestId(null); setVisibleTests([]); setVisibleClinics([]); setDiscoveryError(""); }} className="grid h-12 w-12 place-items-center rounded-xl border border-[#bfe3db] bg-[#eef9f7] text-[#0f766e] shadow-sm transition hover:border-[#0f766e] hover:bg-[#0f766e] hover:text-white disabled:cursor-not-allowed disabled:opacity-40">
              <FilterX className="h-4 w-4" />
            </button>
            {discoveryError ? (
              <div className="col-span-3 lg:col-span-4 rounded-2xl border border-[#f3d3d3] bg-[#fff7f7] px-4 py-3 text-sm text-[#9f2c2c]">
                {discoveryError}
              </div>
            ) : null}
          </div>
        </div>

        {hasActiveSearch ? (
        <div className={`mt-6 grid gap-4 ${selectedTest ? "lg:grid-cols-2 lg:gap-6" : "grid-cols-1"}`}>
          <div className="rounded-[20px] border border-[#cfe8e2] bg-white p-4 shadow-[0_18px_55px_rgba(15,118,110,0.08)] sm:rounded-[24px] sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-xs font-bold uppercase text-[#0f766e]">Tests</div>
                <h3 className="mt-2 text-lg font-extrabold text-[#0f766e] sm:text-xl">Select a lab test</h3>
              </div>
              <Badge variant="outline" className="w-fit border-[#bfe3db] text-[#0f766e]">
                {visibleTests.length}
              </Badge>
            </div>

            <div className="mt-4">
              {discoveryLoading ? (
                <div className="rounded-2xl border border-dashed border-[#d4e7e3] bg-[#fbfdfd] p-4 text-sm text-[#5d747d]">
                  Loading test suggestions...
                </div>
              ) : visibleTests.length > 0 ? (
                <div className="flex flex-wrap gap-3">
                  {visibleTests.map((test) => (
                    <button
                      key={test.id}
                      type="button"
                      onClick={() => setSelectedTestId(test.id)}
                      className={`rounded-full border px-4 py-2.5 text-sm font-medium transition sm:text-base ${
                        selectedTestId === test.id
                          ? "border-[#0f766e] bg-[#0f766e] text-white"
                          : "border-[#cfe6e1] bg-white text-[#17313a] hover:border-[#0f766e] hover:text-[#0f766e]"
                      }`}
                    >
                      {test.test_name}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#d4e7e3] bg-[#fbfdfd] p-4 text-sm text-[#5d747d]">
                  {normalizedQuery.length < 2 ? "Enter at least 2 characters to search." : "No matching test suggestions found."}
                </div>
              )}
            </div>
          </div>

          {selectedTest ? (
          <div className="rounded-[20px] border border-[#cfe8e2] bg-white p-4 shadow-[0_18px_55px_rgba(15,118,110,0.08)] sm:rounded-[24px] sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-xs font-bold uppercase text-[#0f766e]">Clinics</div>
                <h3 className="mt-2 text-lg font-extrabold text-[#0f766e] sm:text-xl">
                  {selectedTest ? `Clinics for ${selectedTest.test_name}` : "Select a test first"}
                </h3>
              </div>
              <Badge variant="outline" className="w-fit border-[#bfe3db] text-[#0f766e]">
                {selectedTestClinics.length}
              </Badge>
            </div>

            <div className="mt-4 space-y-3">
              {discoveryLoading ? (
                <div className="rounded-2xl border border-dashed border-[#d4e7e3] bg-[#fbfdfd] p-4 text-sm text-[#5d747d]">
                  Loading clinics...
                </div>
              ) : selectedTestClinics.length > 0 ? (
                paginatedTestClinics.map((clinic) => (
                  <article key={clinic.clinic_id} className="rounded-2xl border border-[#e1efec] p-3 sm:p-4">
                    <p className="text-xs font-bold uppercase text-[#0f766e]">
                      {getLandingLocationLabel(clinic.state) || "Clinic"}
                    </p>
                    <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-bold text-[#0f172a] sm:text-base">{clinic.clinic_name}</h4>
                        <div className="mt-2 flex items-start gap-2 text-sm text-[#5d7580]">
                          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#0f766e]" />
                          <span className="break-words">
                            {clinic.address ||
                              [
                                getLandingLocationLabel(clinic.city),
                                getLandingLocationLabel(clinic.state),
                              ]
                                .filter(Boolean)
                                .join(", ") ||
                              "Address unavailable"}
                          </span>
                        </div>
                      </div>
                      <div className="shrink-0 text-left sm:text-right">
                        <div className="text-sm font-bold text-[#0f766e]">{clinic.selectedTestMapping?.test_name}</div>
                        <div className="mt-1 text-base font-extrabold text-[#0f766e]">
                          ₹{clinic.selectedTestMapping?.discount_price > 0 ? clinic.selectedTestMapping?.discount_price : clinic.selectedTestMapping?.price}
                        </div>
                        {clinic.selectedTestMapping && clinic.selectedTestMapping.discount_price > 0 && clinic.selectedTestMapping.price > 0 ? (
                          <div className="text-xs text-[#7a8d95] line-through">₹{clinic.selectedTestMapping.price}</div>
                        ) : null}
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {getLandingLocationLabel(clinic.city) ? (
                        <Badge variant="outline" className="border-[#d8ebe7] text-[#3f5a63]">
                          {getLandingLocationLabel(clinic.city)}
                        </Badge>
                      ) : null}
                      <Badge variant="outline" className="border-[#d8ebe7] text-[#3f5a63]">
                        Walk-in
                      </Badge>
                      {clinic.selectedTestMapping?.home_collection_available ? (
                        <Badge variant="outline" className="border-[#bfe3db] text-[#0f766e]">
                          Home Collection Available
                        </Badge>
                      ) : null}
                    </div>
                    <div className="mt-3 rounded-xl bg-[#f8fbfb] px-3 py-2">
                      <p className="text-sm font-medium text-[#17313a]">{clinic.selectedTestMapping?.test_name}</p>
                      <p className="text-xs text-[#6b8189]">
                        {clinic.selectedTestMapping?.home_collection_available
                          ? "Center visit and home collection both available"
                          : "Center visit only"}
                      </p>
                    </div>
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={() => handleBookTest(clinic)}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#0f766e] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0d6b63]"
                      >
                        Book Lab Test <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </article>
                ))
              ) : (
                <div className="rounded-2xl border border-dashed border-[#d4e7e3] bg-[#fbfdfd] p-4 text-sm text-[#5d747d]">
                  {normalizedQuery.length < 2 ? "Search to see matching clinics." : "Is selected test ke liye koi clinic mapping nahi mili."}
                </div>
              )}
            </div>
            {selectedTestClinics.length > LANDING_LAB_CLINICS_PER_PAGE ? (
              <div className="mt-5 flex flex-col gap-3 border-t border-[#e1efec] pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-[#5d747d]">
                  Page {clinicResultsPage} of {clinicResultsTotalPages}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 rounded-xl border-[#cfe8e2] px-4 text-[#0f766e] hover:bg-[#f2fbf9]"
                    disabled={clinicResultsPage <= 1}
                    onClick={() =>
                      setClinicResultsPage((current) => Math.max(1, current - 1))
                    }
                  >
                    <ChevronLeft className="mr-1 h-4 w-4" />
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 rounded-xl border-[#cfe8e2] px-4 text-[#0f766e] hover:bg-[#f2fbf9]"
                    disabled={clinicResultsPage >= clinicResultsTotalPages}
                    onClick={() =>
                      setClinicResultsPage((current) =>
                        Math.min(clinicResultsTotalPages, current + 1),
                      )
                    }
                  >
                    Next
                    <ChevronRight className="ml-1 h-4 w-4" />
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
          ) : null}
        </div>
        ) : null}
      </div>
      <LabTestBookingModal
        open={labBookingModalOpen}
        clinicName={selectedLabClinic?.clinic_name || "Selected Lab"}
        clinicCity={getLandingLocationLabel(selectedLabClinic?.city)}
        clinicState={getLandingLocationLabel(selectedLabClinic?.state)}
        testName={selectedLabClinic?.selectedTestMapping?.test_name || "Selected Test"}
        priceLabel={
          selectedLabClinic?.selectedTestMapping
            ? `Rs ${(selectedLabClinic.selectedTestMapping.discount_price > 0
                ? selectedLabClinic.selectedTestMapping.discount_price
                : selectedLabClinic.selectedTestMapping.price).toLocaleString("en-IN")}`
            : "Price unavailable"
        }
        homeCollection={Boolean(selectedLabClinic?.selectedTestMapping?.home_collection_available)}
        lookupStatus={labLookupStatus}
        lookupLoading={labLookupLoading}
        labSlots={labBookingSlots}
        labSlotsLoading={labBookingSlotsLoading}
        bookingSubmitting={labBookingSubmitting}
        locationLoading={labLocationLoading}
        savedAddressAvailable={Boolean(labSavedAddress?.address || (labSavedAddress?.city && labSavedAddress?.state))}
        addressError={labAddressError}
        homeCollectionCoverageMessage={homeCollectionCoverageMessage}
        homeCollectionAllowedForAddress={homeCollectionAllowedForAddress}
        collectionStates={states}
        collectionCities={collectionCities}
        collectionCitiesLoading={collectionCitiesLoading}
        form={labBookingForm}
        onOpenChange={(open) => {
          if (!open) closeLabBookingModal();
          else setLabBookingModalOpen(true);
        }}
        onFormChange={updateLabBookingForm}
        onPatientLookup={lookupLabBookingPatient}
        onUseSavedAddress={useSavedCollectionAddress}
        onUseCurrentLocation={useCurrentLocationForCollection}
        onSubmit={submitLabBooking}
      />
      <Dialog open={labBookingSuccess.open} onOpenChange={(open) => !open && setLabBookingSuccess((current) => ({ ...current, open: false }))}>
        <DialogContent className="max-w-lg rounded-[28px] border border-[#d7e7e3] bg-white p-0">
          <div className="overflow-hidden bg-[linear-gradient(135deg,#0a6a62_0%,#0f766e_52%,#0f5f70_100%)] px-6 py-6 text-white">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-white/12">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/18 backdrop-blur-sm">
                <CheckCircle2 className="h-8 w-8 text-white" />
              </div>
            </div>
            <DialogHeader className="mt-4 text-center">
              <DialogTitle className="text-2xl font-extrabold text-white">Congratulations!</DialogTitle>
              <DialogDescription className="text-sm text-white/85">
                The lab test has been booked successfully.
              </DialogDescription>
            </DialogHeader>
          </div>
          <div className="space-y-4 p-6">
            <div className="rounded-2xl border border-[#d7e7e3] bg-[#f7fbfa] p-4 text-sm text-[#35515b]">
              <p><span className="font-semibold text-[#0f172a]">Patient:</span> {labBookingSuccess.patientName}</p>
              <p className="mt-1"><span className="font-semibold text-[#0f172a]">Mobile:</span> {labBookingSuccess.phone}</p>
              <p className="mt-1"><span className="font-semibold text-[#0f172a]">Lab:</span> {labBookingSuccess.clinicName}</p>
              <p className="mt-1"><span className="font-semibold text-[#0f172a]">Test:</span> {labBookingSuccess.testName}</p>
            </div>
            {labBookingSuccess.generatedPassword ? (
              <div className="rounded-2xl border border-[#cce9da] bg-[#f2fbf6] p-4">
                <div className="flex items-center gap-2 text-[#0f766e]">
                  <FlaskConical className="h-5 w-5" />
                  <p className="font-semibold">Patient login credentials created</p>
                </div>
                <p className="mt-3 text-sm text-[#35515b]">
                  Please save these credentials. The patient can log in using their mobile number and the password below.
                </p>
                <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#6a8088]">Auto-generated Password</p>
                    <p className="mt-1 text-lg font-bold tracking-[0.08em] text-[#0f172a]">{labBookingSuccess.generatedPassword}</p>
                  </div>
                  <button
                    type="button"
                    onClick={copyLabBookingPassword}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#d7e7e3] bg-[#f7fbfa] text-[#35515b] transition-colors hover:bg-[#eef6f4]"
                    aria-label="Copy password"
                  >
                    {labPasswordCopied ? <Check className="h-5 w-5 text-[#0f766e]" /> : <Copy className="h-5 w-5" />}
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-[#d7e7e3] bg-[#f9fcfb] p-4 text-sm text-[#35515b]">
                Existing patient record was used for this booking. The patient can log in with their existing credentials.
              </div>
            )}
            <a
              href="/login"
              onClick={() => setLabBookingSuccess((current) => ({ ...current, open: false }))}
              className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#0f766e] text-sm font-semibold text-white transition-colors duration-200 hover:bg-[#0d6d65]"
            >
              Go to Patient Login
            </a>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

export function LandingPricing({
  billingCycle,
  pricingEntityTab = "clinic",
  onPricingEntityTabChange,
  pricingCards,
  activatingPlanId,
  pricingPosition,
  pricingTotalPositions,
  pricingScrollRef,
  onBillingCycleChange,
  onChoosePlan,
  onScrollSync,
  onDotClick,
}: {
  billingCycle: "monthly" | "yearly";
  pricingEntityTab?: "clinic" | "hospital";
  onPricingEntityTabChange?: (tab: "clinic" | "hospital") => void;
  pricingCards: PricingCard[];
  activatingPlanId: number | null;
  pricingPosition: number;
  pricingTotalPositions: number;
  pricingScrollRef: React.RefObject<HTMLDivElement | null>;
  onBillingCycleChange: (cycle: "monthly" | "yearly") => void;
  onChoosePlan: (plan: PricingCard) => void;
  onScrollSync: () => void;
  onDotClick: (index: number) => void;
}) {
  return (
    <section id="pricing" className="landing-pricing-section py-12 sm:py-14 lg:py-16">
      <div className="landing-page-gutter app-wide-container relative">
        <div className="mx-auto max-w-3xl text-center"><div className="text-xs font-bold uppercase text-[#0f766e] sm:text-sm">Pricing</div><h2 className="mt-4 text-3xl font-extrabold text-[#0f172a] sm:text-4xl lg:text-5xl">Simple pricing for clinics, hospitals, and growing care teams</h2></div>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">{onPricingEntityTabChange ? (<div className="inline-flex rounded-full border border-[#cde2de] bg-white p-1">{([["clinic", "Clinics"], ["hospital", "Hospitals"]] as const).map(([key, label]) => (<button key={key} type="button" onClick={() => onPricingEntityTabChange(key)} className={`rounded-full px-5 py-2 text-sm font-semibold transition-all ${pricingEntityTab === key ? (key === "hospital" ? "bg-[#0f172a] text-white shadow-[0_8px_20px_rgba(15,23,42,0.22)]" : "bg-[#0f766e] text-white shadow-[0_8px_20px_rgba(15,118,110,0.22)]") : "text-[#35505a]"}`}>{label}</button>))}</div>) : null}<div className="landing-pricing-toggle inline-flex rounded-full border border-[#cde2de] bg-white p-1">{(["monthly","yearly"] as const).map((cycle) => <button key={cycle} type="button" onClick={() => onBillingCycleChange(cycle)} className={`rounded-full px-5 py-2 text-sm font-semibold transition-all ${billingCycle === cycle ? "bg-[#0f766e] text-white shadow-[0_8px_20px_rgba(15,118,110,0.22)]" : "text-[#35505a]"}`}>{cycle === "monthly" ? "Monthly" : "Yearly"}</button>)}</div></div>
        <div ref={pricingScrollRef} onScroll={onScrollSync} className="landing-pricing-track mx-auto mt-7 flex snap-x snap-mandatory items-stretch gap-3 overflow-x-auto px-1 pb-5 pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:w-[320px] sm:max-w-full sm:gap-4 sm:px-0 md:w-[656px] lg:w-[696px] xl:w-[1056px]">
          {pricingCards.map((plan, index) => {
            const isHighlighted = plan.featured || (pricingCards.length >= 2 && index === 1);
            return (
              <article key={`${plan.name}-${index}`} style={{ "--pricing-delay": `${index * 90}ms` } as React.CSSProperties} className={`landing-pricing-card flex w-[calc(100vw-2.75rem)] min-w-[calc(100vw-2.75rem)] max-w-[calc(100vw-2.75rem)] flex-none snap-center flex-col rounded-[22px] border p-4 sm:w-[320px] sm:min-w-[320px] sm:max-w-[320px] sm:snap-start sm:rounded-[24px] sm:p-5 lg:w-[340px] lg:min-w-[340px] lg:max-w-[340px] ${isHighlighted ? "landing-pricing-card--featured border-[#0f766e] bg-[linear-gradient(180deg,#092332_0%,#0f766e_100%)] text-white" : "border-[#dbe8e6] bg-white text-[#0f172a]"}`}>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3"><div className={`text-xs font-bold uppercase ${isHighlighted ? "text-white/75" : "text-[#67808b]"}`}>{plan.name}</div>{isHighlighted && <div className="w-fit rounded-full bg-white/14 px-2.5 py-1 text-[10px] font-bold uppercase">Most Popular</div>}</div>
                <div className="mt-5 flex flex-col items-start gap-1 sm:flex-row sm:items-end sm:gap-2"><div className="text-3xl font-extrabold leading-none sm:text-4xl">{billingCycle === "yearly" ? plan.yearlyPrice : plan.monthlyPrice}</div><div className={`text-sm sm:pb-1 ${isHighlighted ? "text-white/75" : "text-[#6a8088]"}`}>{billingCycle === "yearly" ? plan.yearlyPeriod : plan.monthlyPeriod}</div></div>
                <p className={`mt-3 text-[13px] leading-6 ${isHighlighted ? "text-white/80" : "text-[#556874]"}`}>{plan.summary}</p>
                <div className="mt-4 grid flex-1 content-start gap-2.5">{plan.features.map((feature) => <div key={feature} className={`landing-pricing-feature flex items-start gap-2.5 rounded-xl border px-3 py-2 ${isHighlighted ? "border-white/10 bg-white/5" : "border-[#e7f0ef] bg-[#f8fcfb]"}`}><CheckCircle2 className={`mt-0.5 h-4 w-4 shrink-0 ${isHighlighted ? "text-[#9ff7e8]" : "text-[#0f766e]"}`} /><span className="text-[13px] leading-5">{feature}</span></div>)}</div>
                <button type="button" onClick={() => onChoosePlan(plan)} disabled={activatingPlanId === plan.planId} className={`landing-pricing-cta mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold ${isHighlighted ? "border border-white/20 bg-white text-[#0f766e]" : "bg-[#0f766e] text-white"}`}>{activatingPlanId === plan.planId ? "Activating..." : plan.isPaid ? "Choose Paid Plan" : "Choose Free Plan"} <ArrowRight className="h-4 w-4" /></button>
              </article>
            );
          })}
        </div>
        <div className="mt-5 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onDotClick(Math.max(0, pricingPosition - 1))}
            disabled={pricingPosition === 0}
            aria-label="Scroll pricing left"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#cfe3df] bg-white text-[#0f766e] transition hover:border-[#0f766e] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center justify-center gap-2">{Array.from({ length: pricingTotalPositions }).map((_, index) => <button key={index} type="button" onClick={() => onDotClick(index)} aria-label={`Go to pricing card ${index + 1}`} className={`h-2.5 rounded-full transition ${index === pricingPosition ? "w-7 bg-[#0f766e]" : "w-2.5 bg-[#bdd8d3]"}`} />)}</div>
          <button
            type="button"
            onClick={() => onDotClick(Math.min(pricingTotalPositions - 1, pricingPosition + 1))}
            disabled={pricingPosition >= pricingTotalPositions - 1}
            aria-label="Scroll pricing right"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#cfe3df] bg-white text-[#0f766e] transition hover:border-[#0f766e] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}

export function LandingVideo({
  doctors,
  doctorStates,
  doctorCities,
  doctorSpecialties,
  doctorSearchQuery,
  doctorStateId,
  doctorCity,
  doctorSpecialty,
  doctorLoading,
  doctorError,
  doctorCitiesLoading,
  consultationModalOpen,
  selectedConsultationDoctor,
  consultationForm,
  consultationLookupStatus,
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
  consultationSuccess,
  onConsultationModalOpenChange,
  onConsultationFormChange,
  onConsultationPhoneLookup,
  onConsultationPreparePatient,
  onConsultationSubmit,
  onConsultationRechargeOpenChange,
  onConsultationRechargeAmountChange,
  onConsultationRecharge,
  onConsultationSuccessClose,
  onDoctorSearchQueryChange,
  onDoctorStateChange,
  onDoctorCityChange,
  onDoctorSpecialtyChange,
  onDoctorSearch,
  onDoctorRetry,
  onDoctorAction,
}: {
  doctors: LandingDoctor[];
  doctorStates: { id: number; state_name: string; state_code: string }[];
  doctorCities: string[];
  doctorSpecialties: string[];
  doctorSearchQuery: string;
  doctorStateId: string;
  doctorCity: string;
  doctorSpecialty: string;
  doctorLoading: boolean;
  doctorError: string;
  doctorCitiesLoading: boolean;
  consultationModalOpen: boolean;
  selectedConsultationDoctor: LandingDoctor | null;
  consultationForm: {
    fullName: string;
    phoneNumber: string;
    patientDateOfBirth: string;
    preferredSpecialty: string;
    symptoms: string;
    preferredDate: string;
    preferredTime: string;
    selectedDoctorId: string;
    selectedMode: "video" | "chat";
    selectedClinicId: string;
    patientFound: boolean;
  };
  consultationLookupStatus: "idle" | "found" | "not_found" | "prepared";
  consultationLookupLoading: boolean;
  consultationSlots: string[];
  consultationSlotsLoading: boolean;
  consultationSubmitting: boolean;
  consultationWalletBalance: number;
  consultationWalletLoading: boolean;
  consultationRechargeOpen: boolean;
  consultationRechargeAmount: string;
  consultationRecharging: boolean;
  consultationPricingSummary: {
    mode: "per_minute" | "fixed_fee";
    label: string;
    helper: string;
    amount: number;
  } | null;
  consultationHasInsufficientWallet: boolean;
  consultationAvailableTalkMinutes: number;
  consultationSuccess: {
    open: boolean;
    patientName: string;
    phone: string;
    appointmentDate: string;
    appointmentTime: string;
    generatedPassword: string | null;
  };
  onConsultationModalOpenChange: (open: boolean) => void;
  onConsultationFormChange: (field: "fullName" | "phoneNumber" | "patientDateOfBirth" | "preferredSpecialty" | "symptoms" | "preferredDate" | "preferredTime", value: string) => void;
  onConsultationPhoneLookup: () => void;
  onConsultationPreparePatient: () => void;
  onConsultationSubmit: () => void;
  onConsultationRechargeOpenChange: (open: boolean) => void;
  onConsultationRechargeAmountChange: (value: string) => void;
  onConsultationRecharge: () => void;
  onConsultationSuccessClose: () => void;
  onDoctorSearchQueryChange: (value: string) => void;
  onDoctorStateChange: (value: string) => void;
  onDoctorCityChange: (value: string) => void;
  onDoctorSpecialtyChange: (value: string) => void;
  onDoctorSearch: () => void;
  onDoctorRetry: () => void;
  onDoctorAction: (doctor: LandingDoctor, mode: "video" | "chat") => void;
}) {
  const [passwordCopied, setPasswordCopied] = useState(false);

  const formatAppointmentDate = (value: string) => {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatAppointmentTime = (value: string) => {
    if (!value) return "";
    const trimmed = String(value).trim();
    const matched = trimmed.match(/^(\d{2}):(\d{2})/);
    if (!matched) return trimmed;
    const hours = Number(matched[1]);
    const minutes = matched[2];
    const suffix = hours >= 12 ? "PM" : "AM";
    const normalizedHours = hours % 12 || 12;
    return `${normalizedHours}:${minutes} ${suffix}`;
  };

  const handleCopyPassword = async (password: string) => {
    try {
      await navigator.clipboard.writeText(password);
      setPasswordCopied(true);
      toast.success("Password copied");
      window.setTimeout(() => setPasswordCopied(false), 1800);
    } catch {
      toast.error("Failed to copy password");
    }
  };

  return (
    <section id="video-consultation" className="px-4 py-14 sm:px-5 sm:py-16 md:px-8 md:py-20 lg:px-10">
      <div className="app-wide-container rounded-[34px] border border-[#cbe3de] bg-[linear-gradient(140deg,#0a6a62_0%,#0f766e_48%,#0f5f70_100%)] p-4 text-white sm:p-6 lg:p-8 2xl:p-10">
        <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr]">
          <div><div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-bold uppercase"><Video className="h-4 w-4" /> Video Consultation</div><h2 className="mt-4 text-3xl font-extrabold sm:text-4xl">Book your first consultation</h2><p className="mt-4 max-w-2xl text-sm leading-7 text-white/85 sm:text-base sm:leading-8">Connect patients with the right doctor through a simple booking experience designed for quick verification, accurate patient matching, and smooth appointment scheduling.</p></div>
          <div className="rounded-[26px] border border-white/20 bg-white/10 p-4 sm:p-6">
            <div className="space-y-4">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
                <p className="text-sm font-semibold text-white">How booking works</p>
                <ul className="mt-3 space-y-2 text-sm text-white/80">
                  <li>1. Select `Video` or `Chat` from the doctor card.</li>
                  <li>2. Search the patient using their mobile number.</li>
                  <li>3. Continue with booking for existing patients or register a new patient instantly.</li>
                </ul>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4">
                <p className="text-sm font-semibold text-white">Selected booking</p>
                {selectedConsultationDoctor ? (
                  <div className="mt-3 space-y-2 text-sm text-white/80">
                    <p className="font-semibold text-white">{selectedConsultationDoctor.fullName}</p>
                    <p>{selectedConsultationDoctor.specialization}</p>
                    <p>{consultationForm.selectedMode === "chat" ? "Chat consultation" : "Video consultation"}</p>
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-white/75">Choose a doctor to open the booking window and continue with patient verification.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      <ConsultationBookingModal
        open={consultationModalOpen}
        doctor={selectedConsultationDoctor}
        lookupStatus={consultationLookupStatus}
        lookupLoading={consultationLookupLoading}
        consultationSlots={consultationSlots}
        consultationSlotsLoading={consultationSlotsLoading}
        consultationSubmitting={consultationSubmitting}
        walletBalance={consultationWalletBalance}
        walletLoading={consultationWalletLoading}
        rechargeOpen={consultationRechargeOpen}
        rechargeAmount={consultationRechargeAmount}
        recharging={consultationRecharging}
        pricingSummary={consultationPricingSummary}
        hasInsufficientWallet={consultationHasInsufficientWallet}
        availableTalkMinutes={consultationAvailableTalkMinutes}
        form={consultationForm}
        onOpenChange={onConsultationModalOpenChange}
        onFormChange={onConsultationFormChange}
        onPatientLookup={onConsultationPhoneLookup}
        onPreparePatient={onConsultationPreparePatient}
        onSubmit={onConsultationSubmit}
        onRechargeOpenChange={onConsultationRechargeOpenChange}
        onRechargeAmountChange={onConsultationRechargeAmountChange}
        onRecharge={onConsultationRecharge}
      />
      <Dialog open={consultationSuccess.open} onOpenChange={(open) => !open && onConsultationSuccessClose()}>
        <DialogContent className="w-[calc(100vw-1.5rem)] max-w-lg rounded-[28px] border border-[#d7e7e3] bg-white p-0 sm:w-full">
          <div className="overflow-hidden bg-[linear-gradient(135deg,#0a6a62_0%,#0f766e_52%,#0f5f70_100%)] px-6 py-6 text-white">
            <div className="consultation-success-icon-shell mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/12 sm:h-20 sm:w-20">
              <div className="consultation-success-icon-core flex h-12 w-12 items-center justify-center rounded-full bg-white/18 backdrop-blur-sm sm:h-14 sm:w-14">
                <CheckCircle2 className="h-8 w-8 text-white" />
              </div>
            </div>
            <DialogHeader className="mt-4 text-center">
              <DialogTitle className="text-2xl font-extrabold text-white">Congratulations!</DialogTitle>
              <DialogDescription className="text-sm text-white/85">
                The appointment has been booked successfully.
              </DialogDescription>
            </DialogHeader>
          </div>
          <div className="space-y-4 p-6">
            <div className="rounded-2xl border border-[#d7e7e3] bg-[#f7fbfa] p-4 text-sm text-[#35515b]">
              <p><span className="font-semibold text-[#0f172a]">Patient:</span> {consultationSuccess.patientName}</p>
              <p className="mt-1"><span className="font-semibold text-[#0f172a]">Mobile:</span> {consultationSuccess.phone}</p>
              <p className="mt-1">
                <span className="font-semibold text-[#0f172a]">Appointment:</span>{" "}
                {formatAppointmentDate(consultationSuccess.appointmentDate)}
                {consultationSuccess.appointmentTime ? ` at ${formatAppointmentTime(consultationSuccess.appointmentTime)}` : ""}
              </p>
            </div>

            {consultationSuccess.generatedPassword ? (
              <div className="consultation-success-credentials rounded-2xl border border-[#cce9da] bg-[#f2fbf6] p-4">
                <div className="flex items-center gap-2 text-[#0f766e]">
                  <KeyRound className="h-5 w-5" />
                  <p className="font-semibold">Patient login credentials created</p>
                </div>
                <p className="mt-3 text-sm text-[#35515b]">
                  Please save these credentials. The patient can log in using their mobile number and the password below.
                </p>
                <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#6a8088]">Auto-generated Password</p>
                    <p className="mt-1 text-lg font-bold tracking-[0.08em] text-[#0f172a]">{consultationSuccess.generatedPassword}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyPassword(consultationSuccess.generatedPassword || "")}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#d7e7e3] bg-[#f7fbfa] text-[#35515b] transition-colors hover:bg-[#eef6f4]"
                    aria-label="Copy password"
                  >
                    {passwordCopied ? <Check className="h-5 w-5 text-[#0f766e]" /> : <Copy className="h-5 w-5" />}
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-[#d7e7e3] bg-[#f9fcfb] p-4 text-sm text-[#35515b]">
                Existing patient record was used for this booking. The patient can log in with their existing credentials.
              </div>
            )}

            <a
              href="/login"
              onClick={onConsultationSuccessClose}
              className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#0f766e] text-sm font-semibold text-white transition-colors duration-200 hover:bg-[#0d6d65]"
            >
              Go to Patient Login
            </a>
          </div>
        </DialogContent>
      </Dialog>
      <DoctorSearchSection
        query={doctorSearchQuery}
        stateId={doctorStateId}
        city={doctorCity}
        specialty={doctorSpecialty}
        states={doctorStates}
        cities={doctorCities}
        specialties={doctorSpecialties}
        doctors={doctors}
        loading={doctorLoading}
        error={doctorError}
        citiesLoading={doctorCitiesLoading}
        onQueryChange={onDoctorSearchQueryChange}
        onStateChange={onDoctorStateChange}
        onCityChange={onDoctorCityChange}
        onSpecialtyChange={onDoctorSpecialtyChange}
        onSearch={onDoctorSearch}
        onRetry={onDoctorRetry}
        onVideoClick={(doctor) => onDoctorAction(doctor, "video")}
      />
    </section>
  );
}

export function LandingContact() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", query: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({});
  const [submitting, setSubmitting] = useState(false);

  const updateField = (field: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const validateForm = () => {
    const nextErrors: Partial<Record<keyof typeof form, string>> = {};
    const name = form.name.trim();
    const email = form.email.trim();
    const phone = form.phone.trim();
    const query = form.query.trim();

    if (!name) nextErrors.name = "Full name is required.";
    else if (name.length < 2) nextErrors.name = "Please enter at least 2 characters.";

    if (!email) nextErrors.email = "Email address is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) nextErrors.email = "Please enter a valid email address.";

    if (!phone) nextErrors.phone = "Phone number is required.";
    else if (!/^\d{10}$/.test(phone)) nextErrors.phone = "Please enter a valid 10-digit phone number.";

    if (!query) nextErrors.query = "Please enter your query.";
    else if (query.length < 10) nextErrors.query = "Please enter at least 10 characters.";

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      await apiRequest("/contact", {
        method: "POST",
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          query: form.query.trim(),
        }),
      });
      setForm({ name: "", email: "", phone: "", query: "" });
      setErrors({});
      toast.success("Thank you! Your query has been sent to our team.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "We couldn't send your query. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClassName = "h-12 rounded-xl bg-white px-4 text-[#17313a] shadow-sm";
  const fieldClassName = (hasError: boolean) => hasError
    ? `${inputClassName} border-red-500 focus-visible:border-red-500 focus-visible:ring-red-200`
    : `${inputClassName} border-[#cfe3df] focus-visible:ring-[#0f766e]/30`;
  const textareaClassName = (hasError: boolean) => `min-h-32 resize-y rounded-xl bg-white px-4 py-3 text-[#17313a] shadow-sm ${
    hasError
      ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-200"
      : "border-[#cfe3df] focus-visible:ring-[#0f766e]/30"
  }`;

  return (
    <section id="contact" className="scroll-mt-24 bg-[#f2faf8] px-4 py-16 sm:px-5 sm:py-20 md:px-8 lg:px-10">
      <div className="app-wide-container grid overflow-hidden rounded-[28px] border border-[#cfe5e1] bg-white shadow-[0_24px_70px_-35px_rgba(15,118,110,0.35)] lg:grid-cols-[0.85fr_1.15fr] lg:rounded-[36px]">
        <div className="relative overflow-hidden bg-[#083f43] p-7 text-white sm:p-10 lg:p-12">
          <img
            src="/images/landing/contact-support-specialist.png"
            alt="Healthcare support specialist ready to answer a customer query"
            className="absolute inset-0 h-full w-full object-cover object-center"
            loading="lazy"
            decoding="async"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(145deg,rgba(5,43,49,0.94)_0%,rgba(7,61,62,0.82)_48%,rgba(15,118,110,0.5)_100%)]" />
          <div aria-hidden="true" className="absolute -right-20 -top-20 h-64 w-64 rounded-full border border-white/10 bg-white/5" />
          <div aria-hidden="true" className="absolute -bottom-24 -left-16 h-60 w-60 rounded-full bg-[#50d6c2]/15 blur-2xl" />
          <div className="relative">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-[#9ff7e8]">
              <MessageSquareText className="h-4 w-4" /> Contact us
            </div>
            <h2 className="mt-6 text-3xl font-extrabold leading-tight sm:text-4xl">Have a question about OrboDoc?</h2>
            <p className="mt-4 max-w-md text-sm leading-7 text-white/70 sm:text-base">
              Tell us what you need and our team will help you find the right solution for your clinic, lab, or care team.
            </p>
            <div className="mt-8 space-y-4 text-sm text-white/80">
              <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-[#9ff7e8]"><Mail className="h-5 w-5" /></span><span>Product and plan enquiries</span></div>
              <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-[#9ff7e8]"><Phone className="h-5 w-5" /></span><span>Request a callback from our team</span></div>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-7 sm:p-10 lg:p-12">
          <div className="mb-7">
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#0f766e]">Send a query</p>
            <h3 className="mt-2 text-2xl font-extrabold text-[#0f172a]">We'd love to hear from you</h3>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-semibold text-[#29424b]">
              <span>Full name <span className="text-red-500" aria-hidden="true">*</span><span className="sr-only"> (required)</span></span>
              <Input aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "contact-name-error" : undefined} name="name" autoComplete="name" maxLength={100} value={form.name} onChange={(event) => updateField("name", event.target.value)} placeholder="Enter your name" className={fieldClassName(Boolean(errors.name))} />
              {errors.name ? <span id="contact-name-error" role="alert" className="text-xs font-medium text-red-600">{errors.name}</span> : null}
            </label>
            <label className="grid gap-2 text-sm font-semibold text-[#29424b]">
              <span>Email address <span className="text-red-500" aria-hidden="true">*</span><span className="sr-only"> (required)</span></span>
              <Input aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "contact-email-error" : undefined} type="email" name="email" autoComplete="email" maxLength={160} value={form.email} onChange={(event) => updateField("email", event.target.value)} placeholder="you@example.com" className={fieldClassName(Boolean(errors.email))} />
              {errors.email ? <span id="contact-email-error" role="alert" className="text-xs font-medium text-red-600">{errors.email}</span> : null}
            </label>
            <label className="grid gap-2 text-sm font-semibold text-[#29424b] sm:col-span-2">
              <span>Phone number <span className="text-red-500" aria-hidden="true">*</span><span className="sr-only"> (required)</span></span>
              <Input required aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? "contact-phone-error" : undefined} type="tel" name="phone" autoComplete="tel" inputMode="numeric" maxLength={10} value={form.phone} onChange={(event) => updateField("phone", event.target.value)} placeholder="10-digit mobile number" className={fieldClassName(Boolean(errors.phone))} />
              {errors.phone ? <span id="contact-phone-error" role="alert" className="text-xs font-medium text-red-600">{errors.phone}</span> : null}
            </label>
            <label className="grid gap-2 text-sm font-semibold text-[#29424b] sm:col-span-2">
              <span>How can we help? <span className="text-red-500" aria-hidden="true">*</span><span className="sr-only"> (required)</span></span>
              <Textarea aria-invalid={Boolean(errors.query)} aria-describedby={errors.query ? "contact-query-error" : undefined} name="query" maxLength={2000} rows={5} value={form.query} onChange={(event) => updateField("query", event.target.value)} placeholder="Tell us about your query..." className={textareaClassName(Boolean(errors.query))} />
              {errors.query ? <span id="contact-query-error" role="alert" className="text-xs font-medium text-red-600">{errors.query}</span> : null}
            </label>
          </div>
          <button type="submit" disabled={submitting} className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f766e] px-5 py-3.5 text-sm font-bold text-white shadow-[0_12px_28px_rgba(15,118,110,0.25)] transition hover:bg-[#0b5f55] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-65 sm:w-auto">
            {submitting ? "Sending..." : "Send query"} <Send className="h-4 w-4" />
          </button>
          <p className="mt-4 text-xs leading-5 text-[#6b7f86]">By submitting this form, you agree that our team may contact you about your enquiry.</p>
        </form>
      </div>
    </section>
  );
}

export function LandingFooter({ year, showScrollTop, onScrollTop, onScroll }: { year: number; showScrollTop: boolean; onScrollTop: () => void; onScroll: (target: string) => void; }) {
  const footerNavIcons: Record<(typeof navItems)[number]["target"], React.ComponentType<{ className?: string }>> = {
    home: House,
    "video-consultation": Video,
    "symptom-search": FlaskConical,
    pricing: Tag,
    features: Sparkles,
    contact: ContactFooterIcon,
  };

  return (
    <>
      <footer className="relative overflow-hidden bg-[#071b25] pb-6 pt-24 text-white sm:pt-28">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-24 overflow-hidden sm:h-28">
          <svg viewBox="0 0 1440 150" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
            <path d="M0,52 C220,125 400,4 650,58 C910,114 1120,18 1440,62 L1440,0 L0,0 Z" fill="#dff5f1" />
            <path d="M0,78 C260,18 430,132 720,72 C1010,12 1200,110 1440,54 L1440,0 L0,0 Z" fill="#78d6c7" fillOpacity="0.55" />
            <path d="M0,112 C230,48 470,142 760,88 C1040,38 1240,120 1440,82 L1440,150 L0,150 Z" fill="#071b25" />
          </svg>
        </div>
        <div aria-hidden="true" className="footer-floating-blob footer-floating-blob--one pointer-events-none absolute -left-24 top-28 h-72 w-72 rounded-full bg-[#0f766e]/25 blur-3xl" />
        <div aria-hidden="true" className="footer-floating-blob footer-floating-blob--two pointer-events-none absolute -right-20 bottom-0 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="landing-page-gutter app-wide-container relative grid gap-10 border-b border-white/10 pb-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">
          <div className="grid max-w-md grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 sm:block">
            <div className="footer-logo-orbit relative inline-flex p-1 sm:p-3">
              <span aria-hidden="true" className="footer-orbit-dot" />
              <button type="button" onClick={() => onScroll("home")} className="relative z-10 rounded-xl bg-white p-1.5 transition hover:-translate-y-1 hover:shadow-[0_14px_35px_rgba(45,212,191,0.2)] sm:rounded-2xl sm:p-2">
                <img src="/orbodoc.png" alt="OrboDoc home" className="h-9 w-auto object-contain min-[400px]:h-10 sm:h-14" />
              </button>
            </div>
            <p className="m-0 text-[11px] leading-5 text-white/65 min-[400px]:text-xs sm:mt-5 sm:text-sm sm:leading-7">
              One connected platform for clinic operations, doctor consultations, lab discovery, billing, and better patient experiences.
            </p>
            <div className="col-span-2 mt-3 inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-300/15 bg-white/5 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-[#74ead7] sm:mt-5 sm:gap-2 sm:px-4 sm:py-2 sm:text-xs">
              <Sparkles className="h-4 w-4" /> Trusted clinic platform
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-[0.18em] text-[#74ead7]">Quick Links</h3>
            <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-3">
              {navItems.map((item) => {
                const LinkIcon = footerNavIcons[item.target];
                return (
                  <button key={item.target} type="button" onClick={() => onScroll(item.target)} className="footer-quick-link group relative inline-flex min-w-0 w-full items-center gap-2 border-none bg-transparent p-0 pr-1 text-left text-xs text-white/70 sm:gap-3 sm:text-sm">
                    <span className="footer-quick-link-icon"><LinkIcon className="h-4 w-4" /></span>
                    <span className="relative min-w-0 leading-tight">{item.label}<span aria-hidden="true" className="footer-quick-link-line" /></span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-[0.18em] text-[#74ead7]">Built For</h3>
            <div className="mt-5 grid grid-cols-2 gap-2 text-[11px] text-white/70 sm:gap-3 sm:text-sm">
              {[["Single & multi-clinics", BadgeCheck], ["Independent doctors", Stethoscope], ["Diagnostic laboratories", FlaskConical], ["Patients & care teams", Sparkles]].map(([label, Icon]) => {
                const BuiltForIcon = Icon as typeof BadgeCheck;
                return <div key={String(label)} className="footer-built-for group flex min-w-0 items-center gap-2 rounded-xl border border-white/5 bg-white/[0.035] px-2 py-2.5 transition hover:border-[#45d8c1]/25 hover:bg-white/[0.07] sm:gap-3 sm:px-3">
                  <span className="footer-built-for-icon"><BuiltForIcon className="h-4 w-4" /></span>
                  <span className="min-w-0 leading-tight">{label}</span>
                </div>;
              })}
            </div>
          </div>
        </div>

        <div className="landing-page-gutter app-wide-container relative flex flex-col items-center justify-between gap-3 pt-6 text-center text-xs text-white/50 sm:flex-row sm:text-left">
          <div>&copy; {year} <span className="font-bold text-white/85">OrboDoc</span>. All rights reserved.</div>
          <div className="inline-flex items-center gap-2"><Stethoscope className="h-4 w-4 text-[#45d8c1]" /> Built for modern healthcare operations</div>
        </div>
      </footer>
      {showScrollTop && <button type="button" onClick={onScrollTop} className="fixed bottom-4 right-4 z-50 inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#cfe3df] bg-[#0f766e] text-white shadow-[0_16px_28px_rgba(15,118,110,0.32)] sm:bottom-7 sm:right-7"><ChevronUp className="h-5 w-5" /></button>}
    </>
  );
}
