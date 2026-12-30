import { useEffect, useMemo, useRef, useState } from "react";
import { format } from "date-fns";
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Building2,
  Check,
  ChevronsUpDown,
  FilterX,
  Globe2,
  IndianRupee,
  Loader2,
  LocateFixed,
  MapPin,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Video,
  Wallet,
} from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AppointmentFields } from "@/components/patients/book-appointment/AppointmentFields";
import type { ConsultationMode, DoctorOption } from "@/components/patients/book-appointment/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { API_ROOT } from "@/config/api";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { startPatientWalletRecharge } from "@/lib/patientWalletRecharge";
import { fetchPatientWalletBalance, updatePatientWalletBalance } from "@/lib/patientWalletBalance";
import { fetchCities, fetchStates } from "@/services/api/auth/signupService";
import {
  masterDataService,
  type DoctorConsultationFeeItem,
} from "@/services/api/masterDataService";
import type { IndiaCity, IndiaState } from "@/types/auth/signup";

type MarketplaceDoctor = DoctorOption & {
  clinicId: string;
  clinicName: string;
  imageUrl?: string;
  isVerified?: boolean;
};

type ClinicOption = {
  id: string;
  name: string;
  city?: string;
  state?: string;
  latitude?: number | null;
  longitude?: number | null;
  distanceKm?: number | null;
  imageUrl?: string;
  isVerified?: boolean;
  doctors: MarketplaceDoctor[];
};

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

type ProviderDoctorRecord = Record<string, unknown>;
type ProviderClinicRecord = Record<string, unknown> & {
  doctors?: ProviderDoctorRecord[];
};
type SlotRecord =
  | string
  | { available?: boolean; is_available?: boolean; time?: unknown };

type LocationOption = {
  label: string;
  searchValue?: string;
  value: string;
};

function LocationDropdown({
  disabled = false,
  loading = false,
  loadingLabel,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  value,
}: {
  disabled?: boolean;
  loading?: boolean;
  loadingLabel: string;
  onChange: (value: string) => void;
  options: LocationOption[];
  placeholder: string;
  searchPlaceholder: string;
  value: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled || loading}
          className="h-9 w-full justify-between rounded-lg bg-white px-2.5 text-xs font-normal shadow-sm"
        >
          <span className={`truncate ${selected ? "text-slate-800" : "text-muted-foreground"}`}>
            {loading ? loadingLabel : selected?.label || placeholder}
          </span>
          {loading ? (
            <Loader2 className="ml-2 h-4 w-4 shrink-0 animate-spin opacity-60" />
          ) : (
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[--radix-popover-trigger-width] p-0">
        <Command>
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList className="max-h-52 overflow-y-auto overscroll-contain">
            <CommandEmpty>No matching location found.</CommandEmpty>
            {options.map((option) => (
              <CommandItem
                key={option.value}
                value={option.searchValue || option.label}
                onSelect={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                className="py-2 text-xs"
              >
                <Check className={`mr-2 h-4 w-4 ${value === option.value ? "opacity-100" : "opacity-0"}`} />
                <span className="truncate">{option.label}</span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

const getStartOfToday = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
};

export default function PatientConsultationBookingPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { token, user } = useAuth();

  const requestedDoctorId = searchParams.get("doctorId") || "";
  const requestedClinicId = searchParams.get("clinicId") || "";
  const requestedMode = (searchParams.get("mode") || "video").toLowerCase();
  const isChatRequest = requestedMode === "chat";

  const patientId = String(
    user?.patient_id ??
      user?.user_id ??
      user?.id ??
      "",
  ).trim();

  const [consultationMode, setConsultationMode] = useState<ConsultationMode>(
    requestedMode === "video" || requestedMode === "chat" ? "video" : "in_person",
  );
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [selectedTime, setSelectedTime] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState(requestedDoctorId);
  const [doctorConsultTypes, setDoctorConsultTypes] = useState<DoctorConsultationFeeItem[]>([]);
  const [selectedConsultTypeId, setSelectedConsultTypeId] = useState<number | null>(null);
  const [doctorSearch, setDoctorSearch] = useState("");
  const [doctorPopoverOpen, setDoctorPopoverOpen] = useState(false);
  const [notes, setNotes] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [doctors, setDoctors] = useState<MarketplaceDoctor[]>([]);
  const [clinics, setClinics] = useState<ClinicOption[]>([]);
  const [states, setStates] = useState<IndiaState[]>([]);
  const [cities, setCities] = useState<IndiaCity[]>([]);
  const [selectedState, setSelectedState] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locatingUser, setLocatingUser] = useState(false);
  const [radiusKm, setRadiusKm] = useState("all");
  const [statesLoading, setStatesLoading] = useState(false);
  const [citiesLoading, setCitiesLoading] = useState(false);
  const [selectedClinic, setSelectedClinic] = useState(requestedClinicId);
  const [clinicSearch, setClinicSearch] = useState("");
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [slotsError, setSlotsError] = useState("");
  const [slotsReloadKey, setSlotsReloadKey] = useState(0);
  const slotCacheRef = useRef(
    new Map<string, { slots: string[]; expiresAt: number }>(),
  );
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [walletBalance, setWalletBalance] = useState(0);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [recharging, setRecharging] = useState(false);

  useEffect(() => {
    let active = true;
    setStates([]);
    setCities([]);

    const loadStates = async () => {
      setStatesLoading(true);
      try {
        const rows = (await fetchStates()) as IndiaState[];
        if (active) setStates(rows);
      } catch (error) {
        if (!active) return;
        console.error("Failed to load states:", error);
        toast({
          title: "Location error",
          description: "Unable to load states. Please try again.",
          variant: "destructive",
        });
      } finally {
        if (active) setStatesLoading(false);
      }
    };

    void loadStates();
    return () => { active = false; };
  }, [toast]);

  useEffect(() => {
    let active = true;
    setCities([]);

    if (!selectedState) return () => { active = false; };

    const loadCities = async () => {
      setCitiesLoading(true);
      try {
        const rows = (await fetchCities(selectedState)) as IndiaCity[];
        if (active) setCities(rows);
      } catch (error) {
        if (!active) return;
        console.error("Failed to load cities:", error);
        toast({
          title: "Location error",
          description: "Unable to load cities. Please try again.",
          variant: "destructive",
        });
      } finally {
        if (active) setCitiesLoading(false);
      }
    };

    void loadCities();
    return () => { active = false; };
  }, [selectedState, toast]);

  useEffect(() => {
    setConsultationMode(
      requestedMode === "video" || isChatRequest ? "video" : "in_person",
    );
    if (isChatRequest) {
      setNotes((current) =>
        current.includes("Preferred mode: Chat")
          ? current
          : [current.trim(), "Preferred mode: Chat"].filter(Boolean).join("\n"),
      );
    }
  }, [isChatRequest, requestedMode]);

  useEffect(() => {
    let active = true;

    const loadClinicsAndDoctors = async () => {
      setLoadingDoctors(true);
      try {
        const providerRows: ProviderClinicRecord[] = [];
        let offset = 0;
        let hasMore = true;

        while (hasMore) {
          const queryParams = new URLSearchParams({
            category: "clinic",
            limit: "100",
            offset: String(offset),
          });
          if (userLocation) {
            queryParams.set("lat", String(userLocation.lat));
            queryParams.set("lng", String(userLocation.lng));
            if (radiusKm !== "all") queryParams.set("radius_km", radiusKm);
          }
          const response = await fetch(
            `${API_ROOT}/public/providers?${queryParams.toString()}`,
          );
          const result = await response.json().catch(() => ({}));
          if (!response.ok || !result?.success) {
            throw new Error(result?.message || "Failed to load clinics");
          }
          const pageRows = Array.isArray(result?.data)
            ? (result.data as ProviderClinicRecord[])
            : [];
          providerRows.push(...pageRows);
          hasMore = Boolean(result?.pagination?.has_more) && pageRows.length > 0;
          offset += pageRows.length;
        }

        const normalizedClinics: ClinicOption[] = providerRows
          .map((clinic) => {
            const clinicId = String(clinic.id ?? clinic.source_id ?? "");
            const clinicName = String(clinic.name ?? "Clinic");
            const clinicDoctors: MarketplaceDoctor[] = (Array.isArray(clinic.doctors)
              ? clinic.doctors
              : []
            ).map((doctor: ProviderDoctorRecord) => ({
              id: String(doctor.id ?? ""),
              clinicId,
              clinicName,
              name: String(doctor.name ?? "Doctor"),
              department: String(doctor.specialty ?? "General Physician"),
              doctorType: String(doctor.doctor_type ?? "clinic_doctor"),
              consultationFee: Number(doctor.consultation_fee ?? 0),
              videoRatePerMinute: Number(doctor.video_rate_per_minute ?? 0),
              availableDays: String(doctor.available_days ?? ""),
              isDoctor: Boolean(doctor.is_doctor ?? true),
              isVideoEnabled: Boolean(doctor.is_video_enabled),
              imageUrl: doctor.image_url ? String(doctor.image_url) : undefined,
              isVerified: Boolean(doctor.is_verified),
            })).filter((doctor) => doctor.id);

            return {
              id: clinicId,
              name: clinicName,
              city: clinic.city ? String(clinic.city) : undefined,
              state: clinic.state ? String(clinic.state) : undefined,
              latitude: clinic.latitude !== null && clinic.latitude !== undefined ? Number(clinic.latitude) : null,
              longitude: clinic.longitude !== null && clinic.longitude !== undefined ? Number(clinic.longitude) : null,
              distanceKm: clinic.distance_km !== null && clinic.distance_km !== undefined ? Number(clinic.distance_km) : null,
              imageUrl: clinic.image_url ? String(clinic.image_url) : undefined,
              isVerified: Boolean(clinic.is_verified),
              doctors: clinicDoctors,
            };
          })
          .filter((clinic) => clinic.id && clinic.doctors.length > 0);

        const normalized = normalizedClinics.flatMap((clinic) => clinic.doctors);

        if (!active) return;
        setClinics(normalizedClinics);
        setDoctors(normalized);

        const requestedDoctor = normalized.find((doctor) => doctor.id === requestedDoctorId);
        if (requestedDoctor) {
          setSelectedDoctor(requestedDoctorId);
          setSelectedClinic(requestedDoctor.clinicId);
        } else if (
          requestedClinicId &&
          normalizedClinics.some((clinic) => clinic.id === requestedClinicId)
        ) {
          setSelectedClinic(requestedClinicId);
        }
      } catch (error) {
        if (!active) return;
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to load doctors",
          variant: "destructive",
        });
      } finally {
        if (active) setLoadingDoctors(false);
      }
    };

    void loadClinicsAndDoctors();
    return () => {
      active = false;
    };
  }, [radiusKm, requestedClinicId, requestedDoctorId, toast, userLocation]);

  useEffect(() => {
    let active = true;

    const loadWallet = async () => {
      if (!token) return;
      try {
        const balance = await fetchPatientWalletBalance(token);
        if (!active) return;
        setWalletBalance(balance);
      } catch (error) {
        if (!active) return;
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to load wallet balance",
          variant: "destructive",
        });
      }
    };

    void loadWallet();
    return () => {
      active = false;
    };
  }, [toast, token]);

  const selectedDoctorInfo = doctors.find(
    (doctor) => doctor.id === selectedDoctor,
  );

  useEffect(() => {
    if (!selectedDoctor || !selectedDate || !token) {
      setAvailableSlots([]);
      setSlotsError("");
      return;
    }

    let active = true;

    const loadSlots = async () => {
      setLoadingSlots(true);
      setSlotsError("");
      try {
        const slotParams = new URLSearchParams({
          doctor_id: selectedDoctor,
          date: format(selectedDate, "yyyy-MM-dd"),
        });
        if (selectedDoctorInfo?.clinicId) {
          slotParams.append("clinic_id", selectedDoctorInfo.clinicId);
        }
        if (consultationMode) {
          slotParams.append("consultation_mode", consultationMode);
        }
        const slotCacheKey = slotParams.toString();
        const cached = slotCacheRef.current.get(slotCacheKey);
        if (cached && cached.expiresAt > Date.now()) {
          if (!active) return;
          setAvailableSlots(cached.slots);
          setSelectedTime((current) =>
            current && !cached.slots.includes(current) ? "" : current,
          );
          return;
        }
        const requestSlots = () => fetch(
            `${API_ROOT}/appointments/slots?${slotParams.toString()}`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
            },
          );
        let response: Response;
        try {
          response = await requestSlots();
          if (response.status >= 500) {
            await new Promise((resolve) => window.setTimeout(resolve, 500));
            response = await requestSlots();
          }
        } catch {
          await new Promise((resolve) => window.setTimeout(resolve, 500));
          response = await requestSlots();
        }
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result?.success) {
          throw new Error(result?.message || "Failed to load time slots");
        }

        const payloadData = result?.data || result;
        if (payloadData?.is_on_leave || payloadData?.day_closed) {
          if (!active) return;
          setAvailableSlots([]);
          setSelectedTime("");
          setSlotsError(
            payloadData.message ||
              (payloadData.is_on_leave
                ? "Doctor is on approved leave on this date."
                : "Doctor is not available on this day."),
          );
          return;
        }

        const slots: SlotRecord[] = Array.isArray(result?.data?.slots)
          ? result.data.slots
          : Array.isArray(result?.slots)
            ? result.slots
            : [];

        const freeSlots = slots
          .filter((slot) => {
            if (typeof slot === "string") return true;
            if (typeof slot?.available === "boolean") return slot.available;
            if (typeof slot?.is_available === "boolean") return slot.is_available;
            return true;
          })
          .map((slot) => (typeof slot === "string" ? slot : String(slot.time ?? "")))
          .filter(Boolean);

        if (!active) return;
        slotCacheRef.current.set(slotCacheKey, {
          slots: freeSlots,
          expiresAt: Date.now() + 30_000,
        });
        setAvailableSlots(freeSlots);
        setSelectedTime((current) =>
          current && !freeSlots.includes(current) ? "" : current,
        );
      } catch (error) {
        if (!active) return;
        setAvailableSlots([]);
        setSlotsError(
          error instanceof Error && error.message !== "Failed to load time slots"
            ? error.message
            : "Time slots are temporarily unavailable.",
        );
      } finally {
        if (active) setLoadingSlots(false);
      }
    };

    void loadSlots();
    return () => {
      active = false;
    };
  }, [consultationMode, selectedDate, selectedDoctor, selectedDoctorInfo?.clinicId, slotsReloadKey, token]);

  const filteredDoctors = useMemo(() => {
    const query = doctorSearch.trim().toLowerCase();
    const clinicDoctors = doctors.filter((doctor) => doctor.clinicId === selectedClinic);
    if (!query) return clinicDoctors;
    return clinicDoctors.filter((doctor) => {
      const name = String(doctor.name || "").toLowerCase();
      const department = String(doctor.department || "").toLowerCase();
      return name.includes(query) || department.includes(query);
    });
  }, [doctorSearch, doctors, selectedClinic]);

  const patientProfileCity = String(
    (user as { city?: string; city_name?: string } | null)?.city_name ||
      (user as { city?: string; city_name?: string } | null)?.city ||
      "",
  )
    .trim()
    .toLowerCase();

  const filteredClinics = useMemo(() => {
    const query = clinicSearch.trim().toLowerCase();
    const stateName = states
      .find((state) => String(state.id) === selectedState)
      ?.state_name.trim().toLowerCase();
    const cityName = cities
      .find((city) => String(city.id) === selectedCity)
      ?.city_name.trim().toLowerCase();
    const radiusLimit = radiusKm !== "all" ? Number(radiusKm) : null;

    const enriched = clinics.map((clinic) => {
      let computedDistance = clinic.distanceKm ?? null;
      if (
        computedDistance === null &&
        userLocation &&
        clinic.latitude !== null &&
        clinic.latitude !== undefined &&
        clinic.longitude !== null &&
        clinic.longitude !== undefined
      ) {
        computedDistance = haversineKm(
          userLocation.lat,
          userLocation.lng,
          clinic.latitude,
          clinic.longitude,
        );
      }
      const isSameCity =
        Boolean(patientProfileCity) &&
        String(clinic.city || "").trim().toLowerCase() === patientProfileCity;
      return { ...clinic, distanceKm: computedDistance, isSameCity };
    });

    const filtered = enriched.filter((clinic) => {
      if (stateName && String(clinic.state || "").trim().toLowerCase() !== stateName) return false;
      if (cityName && String(clinic.city || "").trim().toLowerCase() !== cityName) return false;
      if (userLocation && radiusLimit !== null && Number.isFinite(radiusLimit)) {
        if (clinic.distanceKm === null || clinic.distanceKm > radiusLimit) return false;
      }
      if (!query) return true;
      return [clinic.name, clinic.city, clinic.state].some((value) =>
        String(value || "").toLowerCase().includes(query),
      );
    });

    if (userLocation) {
      return filtered.sort((a, b) => {
        if (a.distanceKm === null && b.distanceKm === null) return 0;
        if (a.distanceKm === null) return 1;
        if (b.distanceKm === null) return -1;
        return a.distanceKm - b.distanceKm;
      });
    }
    if (patientProfileCity) {
      return filtered.sort((a, b) => Number(b.isSameCity) - Number(a.isSameCity));
    }
    return filtered;
  }, [cities, clinicSearch, clinics, patientProfileCity, radiusKm, selectedCity, selectedState, states, userLocation]);

  const slotLabelMap = useMemo(
    () =>
      new Map(
        availableSlots.map((time) => [time, format(new Date(`1970-01-01T${time}`), "hh:mm a")]),
      ),
    [availableSlots],
  );

  useEffect(() => {
    if (!selectedDoctorInfo) return;
    if (!selectedDoctorInfo.isVideoEnabled && consultationMode === "video") {
      setConsultationMode("in_person");
    }
  }, [consultationMode, selectedDoctorInfo]);

  const pricingSummary = useMemo(() => {
    if (!selectedDoctorInfo || consultationMode !== "video") return null;
    return {
      label: "Consultation fee",
      helper: "Booking par charge nahi hoga. Call start hote hi consultation fee deduct hogi.",
      amount: Number(selectedDoctorInfo.consultationFee || 0),
      mode: "fixed_fee" as const,
    };
  }, [consultationMode, selectedDoctorInfo]);

  const hasInsufficientWallet =
    pricingSummary !== null &&
    pricingSummary.amount > 0 &&
    walletBalance < pricingSummary.amount;
  const availableTalkMinutes = 0;

  const formatMoney = (value: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(Number.isFinite(value) ? value : 0);

  const selectedClinicInfo = clinics.find(
    (clinic) => clinic.id === selectedClinic,
  );
  useEffect(() => {
    if (!bookingModalOpen || !selectedDoctor || !token) {
      setDoctorConsultTypes([]);
      setSelectedConsultTypeId(null);
      return;
    }
    let cancelled = false;
    masterDataService
      .getDoctorConsultationFees({
        doctorId: selectedDoctor,
        clinicId: selectedDoctorInfo?.clinicId || null,
      })
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res?.items) ? res.items : [];
        setDoctorConsultTypes(list);
        setSelectedConsultTypeId((prev) =>
          prev && list.some((i) => i.consultation_type_id === prev)
            ? prev
            : list[0]?.consultation_type_id ?? null,
        );
      })
      .catch(() => {
        if (!cancelled) setDoctorConsultTypes([]);
      });
    return () => {
      cancelled = true;
    };
  }, [bookingModalOpen, selectedDoctor, selectedDoctorInfo?.clinicId, token]);

  const selectedConsultType = doctorConsultTypes.find(
    (c) => c.consultation_type_id === selectedConsultTypeId,
  );

  const bookingStep = !selectedClinic ? 1 : !selectedDoctor ? 2 : 3;

  const clearProviderSelection = () => {
    setBookingModalOpen(false);
    setSelectedClinic("");
    setSelectedDoctor("");
    setSelectedTime("");
    setDoctorSearch("");
  };

  const handleStateChange = (stateId: string) => {
    setSelectedState(stateId);
    setSelectedCity("");
    clearProviderSelection();
  };

  const handleCityChange = (cityId: string) => {
    setSelectedCity(cityId);
    clearProviderSelection();
  };

  const handleClearLocationFilters = () => {
    setSelectedState("");
    setSelectedCity("");
    setClinicSearch("");
    setUserLocation(null);
    setRadiusKm("all");
    clearProviderSelection();
  };

  const handleUseMyLocation = () => {
    if (userLocation) {
      setUserLocation(null);
      setRadiusKm("all");
      return;
    }
    if (!navigator.geolocation) {
      toast({
        title: "Location unavailable",
        description: "Your browser does not support GPS location.",
        variant: "destructive",
      });
      return;
    }
    setLocatingUser(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSelectedState("");
        setSelectedCity("");
        setLocatingUser(false);
        toast({
          title: "Nearby clinics sorted",
          description: "Showing clinics closest to your location first.",
        });
      },
      (err) => {
        setLocatingUser(false);
        toast({
          title: "Location permission denied",
          description: err.message || "You can still filter by state and city.",
          variant: "destructive",
        });
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const toggleClinicSelection = (clinicId: string) => {
    const unselecting = selectedClinic === clinicId;
    setBookingModalOpen(false);
    setSelectedClinic(unselecting ? "" : clinicId);
    setSelectedDoctor("");
    setSelectedTime("");
    setDoctorSearch("");
  };

  const toggleDoctorSelection = (doctorId: string) => {
    setSelectedDoctor(doctorId);
    setSelectedTime("");
    setBookingModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!patientId) {
      toast({
        title: "Missing patient",
        description: "Please log in as a patient to book a consultation.",
        variant: "destructive",
      });
      return;
    }
    if (!selectedDoctorInfo?.clinicId) {
      toast({
        title: "Missing clinic",
        description: "Selected doctor clinic details are unavailable.",
        variant: "destructive",
      });
      return;
    }
    if (!selectedDoctor || !selectedDate || !selectedTime) {
      toast({
        title: "Missing details",
        description: "Please choose doctor, date, and time slot.",
        variant: "destructive",
      });
      return;
    }
    if (selectedDate < getStartOfToday()) {
      toast({
        title: "Invalid date",
        description: "Appointment date cannot be in the past. Please choose today or a future date.",
        variant: "destructive",
      });
      return;
    }
    if (consultationMode === "video" && hasInsufficientWallet) {
      toast({
        title: "Recharge required",
        description: "Opening secure Razorpay checkout for the required amount.",
      });
      void handleRechargeWallet(
        Math.max(1, Math.ceil((pricingSummary?.amount || 0) - walletBalance)),
      );
      return;
    }

    try {
      setSubmitting(true);
      const response = await fetch(`${API_ROOT}/appointments`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          clinic_id: Number(selectedDoctorInfo.clinicId),
          patient_id: Number(patientId),
          doctor_id: Number(selectedDoctor),
          appointment_date: format(selectedDate, "yyyy-MM-dd"),
          appointment_time: selectedTime,
          consultation_mode: consultationMode,
          consultation_type_id: selectedConsultTypeId || undefined,
          duration_minutes: selectedConsultType?.duration_min || 30,
          booking_source: "patient_app",
          reason: symptoms.trim() || null,
          symptoms,
          notes,
        }),
      });

      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to book consultation");
      }

      toast({
        title: "Consultation booked",
        description: `Your appointment is scheduled for ${format(selectedDate, "dd MMM yyyy")} at ${slotLabelMap.get(selectedTime) || selectedTime}.`,
      });
      navigate("/appointments");
    } catch (error) {
      toast({
        title: "Booking failed",
        description: error instanceof Error ? error.message : "Failed to book consultation",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleRechargeWallet = async (amountOverride?: number) => {
    const amount = amountOverride || 500;
    const restoreBookingModal = bookingModalOpen;
    if (!Number.isFinite(amount) || amount <= 0) {
      toast({
        title: "Invalid amount",
        description: "Please enter a valid recharge amount.",
        variant: "destructive",
      });
      return;
    }

    if (!token) {
      toast({
        title: "Login required",
        description: "Please login again to recharge your wallet.",
        variant: "destructive",
      });
      return;
    }

    try {
      setRecharging(true);
      if (restoreBookingModal) setBookingModalOpen(false);
      await startPatientWalletRecharge({
        amount,
        token,
        patientName: user?.full_name || user?.fullName || user?.name,
        patientEmail: user?.email || user?.patient_email,
        patientPhone: user?.phone || user?.mobile || user?.contact,
        onSuccess: async ({ balance }) => {
          setWalletBalance(balance);
          updatePatientWalletBalance(balance, token);
          toast({
            title: "Wallet recharged",
            description: "Wallet balance updated successfully.",
          });
        },
      });
    } catch (error) {
      const cancelled = error instanceof Error && error.message === "Payment cancelled";
      toast({
        title: cancelled ? "Payment cancelled" : "Recharge failed",
        description:
          error instanceof Error ? error.message : "Failed to recharge wallet",
        variant: cancelled ? "default" : "destructive",
      });
    } finally {
      setRecharging(false);
      if (restoreBookingModal) setBookingModalOpen(true);
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-6xl space-y-6 pb-6">
        <Card className="overflow-hidden border-0 bg-slate-50/70 shadow-[0_24px_70px_-42px_rgba(15,23,42,0.5)] ring-1 ring-slate-200/80">
          <CardHeader className="relative overflow-hidden border-b border-teal-100 bg-gradient-to-br from-teal-950 via-teal-800 to-cyan-700 px-5 py-6 text-white sm:px-8 sm:py-8">
            <span className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
            <span className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-cyan-300/10 blur-2xl" />
            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-xl">
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-teal-50 backdrop-blur">
                  <Sparkles className="h-3.5 w-3.5" />
                  SIMPLE &amp; SECURE BOOKING
                </div>
                <CardTitle className="flex items-center gap-3 text-2xl text-white sm:text-3xl">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20">
                    {isChatRequest ? <MessageSquare className="h-5 w-5" /> : <Stethoscope className="h-5 w-5" />}
                  </span>
                  Book an Appointment
                </CardTitle>
                <CardDescription className="mt-3 text-sm leading-relaxed text-teal-50/80 sm:text-base">
                  Find the right clinic and doctor, then reserve a convenient appointment slot.
                </CardDescription>
              </div>

              <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-white/15 bg-white/10 p-2 backdrop-blur-sm sm:min-w-[25rem] sm:gap-2">
                {[
                  [1, "Clinic"],
                  [2, "Doctor"],
                  [3, "Schedule"],
                ].map(([step, label]) => {
                  const stepNumber = Number(step);
                  const complete = bookingStep > stepNumber;
                  const active = bookingStep === stepNumber;
                  return (
                    <div
                      key={String(label)}
                      className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-xs font-semibold transition-colors min-[400px]:flex-row min-[400px]:gap-2 sm:px-3 ${
                        active ? "bg-white text-teal-900 shadow-sm" : "text-white/75"
                      }`}
                    >
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${complete ? "bg-emerald-400 text-teal-950" : active ? "bg-teal-100 text-teal-800" : "bg-white/10"}`}>
                        {complete ? <Check className="h-3.5 w-3.5" /> : stepNumber}
                      </span>
                      <span className="block max-w-full truncate text-[10px] leading-none min-[400px]:text-xs">{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-5 p-4 sm:p-6 lg:p-8">
            {isChatRequest ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Chat consultations are not live yet. We have kept your preference and prefilled this as a video consultation for now.
              </div>
            ) : null}
            {!selectedDoctorInfo && requestedDoctorId && !loadingDoctors ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>Selected doctor was not found in the current booking list. Please choose another doctor.</span>
                </div>
              </div>
            ) : null}

            <section className="overflow-hidden rounded-[1.75rem] border border-slate-200/90 bg-white shadow-[0_20px_60px_-38px_rgba(15,23,42,0.45)]" aria-labelledby="clinic-selection-title">
              <div className={`${selectedClinic ? "hidden xl:block" : "block"} border-b border-slate-200 bg-gradient-to-r from-slate-50 via-white to-teal-50/50 p-3 sm:p-4`}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-teal-700 text-white shadow-[0_8px_18px_-10px_rgba(15,118,110,0.9)]"><Globe2 className="h-4 w-4" /></span>
                    <div><p className="text-sm font-semibold text-slate-900">Find care near you</p><p className="text-xs text-slate-500">Choose a location or search by clinic name</p></div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      permissionIgnore
                      variant="outline"
                      size="sm"
                      disabled={locatingUser}
                      onClick={handleUseMyLocation}
                      className={`h-8 gap-1.5 rounded-full text-xs font-semibold ${
                        userLocation
                          ? "border-teal-600 bg-teal-600 text-white hover:bg-teal-700 hover:text-white"
                          : "border-teal-200 bg-white text-teal-700 hover:bg-teal-50"
                      }`}
                    >
                      {locatingUser ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LocateFixed className="h-3.5 w-3.5" />}
                      {userLocation ? "Near Me: On" : "Use My Location"}
                    </Button>
                    <span className="rounded-full border border-teal-100 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">{filteredClinics.length} clinics found</span>
                    <button
                      type="button"
                      onClick={handleClearLocationFilters}
                      disabled={
                        !selectedState &&
                        !selectedCity &&
                        !clinicSearch.trim() &&
                        !userLocation &&
                        radiusKm === "all"
                      }
                      aria-label="Clear location filters"
                      title="Clear filters"
                      className="grid h-8 w-8 place-items-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <FilterX className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 min-[430px]:grid-cols-2 lg:grid-cols-4" aria-label="Filter clinics by location">
                  <div className="min-w-0 space-y-1">
                    <Label className="px-1 text-[11px] font-bold uppercase tracking-wider text-teal-700">State</Label>
                    <LocationDropdown
                      value={selectedState}
                      onChange={handleStateChange}
                      options={states.map((state) => ({ value: String(state.id), label: state.state_name, searchValue: `${state.state_name} ${state.state_code}` }))}
                      placeholder="Select state"
                      searchPlaceholder="Search state..."
                      loading={statesLoading}
                      loadingLabel="Loading states..."
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <Label className="px-1 text-[11px] font-bold uppercase tracking-wider text-teal-700">City</Label>
                    <LocationDropdown
                      value={selectedCity}
                      onChange={handleCityChange}
                      options={cities.map((city) => ({ value: String(city.id), label: city.city_name }))}
                      placeholder={selectedState ? "Select city" : "Select state first"}
                      searchPlaceholder="Search city..."
                      disabled={!selectedState}
                      loading={citiesLoading}
                      loadingLabel="Loading cities..."
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <Label htmlFor="radius-filter" className="px-1 text-[11px] font-bold uppercase tracking-wider text-teal-700">Radius</Label>
                    <select
                      id="radius-filter"
                      value={radiusKm}
                      disabled={!userLocation}
                      onChange={(event) => setRadiusKm(event.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <option value="all">{userLocation ? "All distances (Nearest first)" : "Enable GPS first"}</option>
                      <option value="2">Within 2 km</option>
                      <option value="5">Within 5 km</option>
                      <option value="10">Within 10 km</option>
                      <option value="25">Within 25 km</option>
                      <option value="50">Within 50 km</option>
                    </select>
                  </div>
                  <div className="min-w-0 space-y-1">
                    <Label htmlFor="clinic-search" className="px-1 text-[11px] font-bold uppercase tracking-wider text-teal-700">Clinic search</Label>
                    <div className="relative"><Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" /><Input id="clinic-search" value={clinicSearch} onChange={(event) => setClinicSearch(event.target.value)} placeholder="Search clinic or city" className="h-9 rounded-lg border-slate-200 bg-white pl-8 text-xs shadow-sm" /></div>
                  </div>
                </div>
              </div>

              <div className="grid min-h-[36rem] xl:h-[calc(100vh-23rem)] xl:min-h-[36rem] xl:max-h-[46rem] xl:grid-cols-[19rem_minmax(0,1fr)]">
                <aside className={`${selectedClinic ? "hidden xl:flex" : "flex"} min-h-0 flex-col bg-slate-50/80 xl:border-r xl:border-slate-200`}>
                  <div className="border-b border-slate-200 bg-white/70 p-3.5 backdrop-blur sm:p-4">
                    <div className="flex items-center justify-between gap-3">
                      <h2 id="clinic-selection-title" className="flex items-center gap-2 font-semibold text-slate-900">
                        <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-100 to-cyan-100 text-sm font-bold text-teal-800">1</span>
                        Find a clinic
                      </h2>
                      <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                        {filteredClinics.length}
                      </span>
                    </div>
                  </div>

                  <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto overscroll-auto p-2.5">
                    {loadingDoctors ? (
                      <div className="p-8 text-center text-sm text-muted-foreground">Loading clinics...</div>
                    ) : filteredClinics.length ? filteredClinics.map((clinic) => {
                      const active = selectedClinic === clinic.id;
                      return (
                        <button key={clinic.id} type="button" aria-pressed={active} onClick={() => toggleClinicSelection(clinic.id)} className={`group flex w-full min-w-0 items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all ${active ? "border-teal-400 bg-white shadow-[0_10px_24px_-16px_rgba(13,148,136,0.8)] ring-1 ring-teal-400/20" : "border-transparent hover:border-slate-200 hover:bg-white hover:shadow-sm"}`}>
                          <span className={`flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg ${active ? "bg-teal-100 text-teal-700" : "bg-white text-slate-500 ring-1 ring-slate-200"}`}>
                            {clinic.imageUrl ? <img src={clinic.imageUrl} alt="" className="h-full w-full object-cover" /> : <Building2 className="h-5 w-5" />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1 truncate text-sm font-semibold text-slate-900">{clinic.name}{clinic.isVerified ? <BadgeCheck className="h-4 w-4 shrink-0 text-teal-600" /> : null}</span>
                            <span className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground"><MapPin className="h-3 w-3 shrink-0" />{[clinic.city, clinic.state].filter(Boolean).join(", ") || "Location unavailable"}</span>
                            <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-medium text-teal-700">
                              <span>{clinic.doctors.length} doctor{clinic.doctors.length === 1 ? "" : "s"}</span>
                              {clinic.distanceKm !== null && clinic.distanceKm !== undefined ? (
                                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                                  {clinic.distanceKm} km away
                                </span>
                              ) : clinic.isSameCity ? (
                                <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700 ring-1 ring-sky-200">
                                  Same City
                                </span>
                              ) : null}
                            </span>
                          </span>
                          {active ? <Check className="h-4 w-4 shrink-0 text-teal-600" /> : null}
                        </button>
                      );
                    }) : (
                      <div className="space-y-2 p-8 text-center text-sm text-muted-foreground">
                        <p>{userLocation && radiusKm !== "all" ? `No clinics found within ${radiusKm} km with saved GPS location.` : "No clinic found."}</p>
                        {userLocation && radiusKm !== "all" ? (
                          <button type="button" onClick={() => setRadiusKm("all")} className="text-xs font-semibold text-teal-700 underline">
                            Show all clinics
                          </button>
                        ) : null}
                      </div>
                    )}
                  </div>
                </aside>

                <div className={`${!selectedClinic ? "hidden xl:flex" : "flex"} min-h-0 min-w-0 flex-col bg-white`}>
                  <div className="flex flex-col gap-4 border-b border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                    <div className="min-w-0">
                      <h2 id="doctor-selection-title" className="flex items-center gap-2 font-semibold text-slate-900">
                        <button type="button" onClick={() => setSelectedClinic("")} className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 text-slate-500 xl:hidden" aria-label="Back to clinics"><ArrowLeft className="h-4 w-4" /></button>
                        <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-100 to-sky-100 text-sm font-bold text-cyan-800">2</span>Choose a doctor
                      </h2>
                      <p className="mt-1 truncate pl-10 text-sm text-muted-foreground">{selectedClinicInfo ? `Available at ${selectedClinicInfo.name}` : "Select a clinic to view doctors"}</p>
                    </div>
                    <div className="relative w-full sm:max-w-xs">
                      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input value={doctorSearch} onChange={(event) => setDoctorSearch(event.target.value)} placeholder="Search doctor or specialty" className="h-10 rounded-xl bg-slate-50 pl-9" disabled={!selectedClinic} />
                    </div>
                  </div>

                  <div className="min-h-0 flex-1 overflow-y-auto overscroll-auto p-4 sm:p-5">
                    {!selectedClinic ? (
                      <div className="flex h-full min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed bg-slate-50 text-center"><Building2 className="h-9 w-9 text-slate-300" /><p className="mt-3 font-medium text-slate-700">Choose a clinic first</p><p className="mt-1 text-sm text-muted-foreground">Its doctors will appear here</p></div>
                    ) : filteredDoctors.length ? (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {filteredDoctors.map((doctor) => {
                          const active = selectedDoctor === doctor.id;
                          return (
                            <button key={doctor.id} type="button" aria-pressed={active} onClick={() => toggleDoctorSelection(doctor.id)} className={`relative min-w-0 rounded-2xl border p-4 text-left transition-all duration-200 ${active ? "border-cyan-500 bg-gradient-to-br from-cyan-50 to-white shadow-md ring-1 ring-cyan-500/20" : "border-slate-200 hover:-translate-y-0.5 hover:border-cyan-300 hover:shadow-lg"}`}>
                              {active ? <span className="absolute right-3 top-3 rounded-full bg-cyan-600 p-1 text-white"><Check className="h-3.5 w-3.5" /></span> : null}
                              <div className="flex min-w-0 items-center gap-3 pr-5"><span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-cyan-50 text-cyan-700 ring-1 ring-cyan-100">{doctor.imageUrl ? <img src={doctor.imageUrl} alt="" className="h-full w-full object-cover" /> : <Stethoscope className="h-5 w-5" />}</span><span className="min-w-0"><span className="block truncate font-semibold text-slate-900">{doctor.name}</span><span className="block truncate text-xs text-muted-foreground">{doctor.department || "General Physician"}</span></span></div>
                              <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3"><span className="text-xs text-muted-foreground">Consultation fee</span><span className="text-sm font-bold text-cyan-700">{doctor.consultationFee ? formatMoney(Number(doctor.consultationFee)) : "At clinic"}</span></div>
                            </button>
                          );
                        })}
                      </div>
                    ) : <div className="flex min-h-64 items-center justify-center rounded-2xl border border-dashed text-sm text-muted-foreground">No matching doctor found.</div>}
                  </div>
                </div>

              </div>
            </section>
          </CardContent>
        </Card>
      </div>

      <Dialog open={bookingModalOpen && Boolean(selectedDoctor)} onOpenChange={setBookingModalOpen}>
        <DialogContent className="flex max-h-[92vh] flex-col overflow-hidden border-0 p-0 sm:max-w-3xl sm:rounded-3xl">
          <DialogHeader className="shrink-0 border-b border-slate-200 bg-gradient-to-r from-teal-950 via-teal-800 to-cyan-700 px-5 py-5 text-left text-white sm:px-6">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/20"><Stethoscope className="h-5 w-5" /></span>
              <div className="min-w-0">
                <DialogTitle className="text-xl text-white">Schedule appointment</DialogTitle>
                <DialogDescription className="mt-1 truncate text-teal-50/80">
                  {selectedDoctorInfo ? `${selectedDoctorInfo.name} · ${selectedDoctorInfo.department || "General Physician"}` : "Complete your appointment details"}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-slate-50/70 px-4 py-5 sm:px-6">
            <AppointmentFields
              hideDoctorSelector
              availableSlots={availableSlots}
              consultationMode={consultationMode}
              doctorPopoverOpen={doctorPopoverOpen}
              doctorSearch={doctorSearch}
              filteredDoctors={filteredDoctors}
              loadingDoctors={loadingDoctors}
              loadingSlots={loadingSlots}
              slotsError={slotsError}
              onRetrySlots={() => setSlotsReloadKey((current) => current + 1)}
              notes={notes}
              selectedDate={selectedDate}
              selectedDoctor={selectedDoctor}
              selectedDoctorInfo={selectedDoctorInfo}
              selectedTime={selectedTime}
              setConsultationMode={setConsultationMode}
              setDoctorPopoverOpen={setDoctorPopoverOpen}
              setDoctorSearch={setDoctorSearch}
              setNotes={setNotes}
              setSelectedDate={setSelectedDate}
              setSelectedDoctor={setSelectedDoctor}
              setSelectedTime={setSelectedTime}
              setSymptoms={setSymptoms}
              slotLabelMap={slotLabelMap}
              symptoms={symptoms}
              visitTypeSlot={
                doctorConsultTypes.length > 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <Label className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                        Visit Type
                      </Label>
                      {selectedConsultType ? (
                        <span className="text-xs font-semibold text-teal-700">
                          Fee: {Number(selectedConsultType.fee) === 0 ? "Free" : formatMoney(Number(selectedConsultType.fee))}
                          {selectedConsultType.duration_min ? ` · ${selectedConsultType.duration_min} min` : ""}
                        </span>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {doctorConsultTypes.map((ct) => {
                        const active = ct.consultation_type_id === selectedConsultTypeId;
                        return (
                          <button
                            key={ct.consultation_type_id}
                            type="button"
                            onClick={() => setSelectedConsultTypeId(ct.consultation_type_id)}
                            className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                              active
                                ? "border-teal-600 bg-teal-600 text-white shadow-sm"
                                : "border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-300 hover:bg-teal-50"
                            }`}
                          >
                            {ct.name} · {Number(ct.fee) === 0 ? "Free" : `₹${Number(ct.fee).toLocaleString("en-IN")}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null
              }
            />

            {consultationMode === "video" ? (
              <div className="mt-5 rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50 to-cyan-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-teal-800"><Wallet className="h-4 w-4" />Wallet balance</div>
                    <p className="mt-1 text-xl font-bold text-slate-900">{formatMoney(walletBalance)}</p>
                  </div>
                  <Button type="button" size="sm" variant="outline" className="rounded-xl border-teal-200 bg-white transition hover:border-teal-400 hover:bg-teal-700 hover:text-white" disabled={recharging} onClick={() => void handleRechargeWallet(hasInsufficientWallet ? Math.max(1, Math.ceil((pricingSummary?.amount || 0) - walletBalance)) : 500)}>{recharging ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <IndianRupee className="mr-1 h-3.5 w-3.5" />}{recharging ? "Opening..." : "Recharge"}</Button>
                </div>
                {pricingSummary ? <div className="mt-3 border-t border-teal-200/70 pt-3"><p className="text-sm font-medium">{pricingSummary.label}: {formatMoney(pricingSummary.amount)}</p><p className="mt-0.5 text-xs text-muted-foreground">{pricingSummary.helper}</p></div> : null}
                {hasInsufficientWallet ? <p className="mt-2 text-xs font-medium text-red-600">Balance insufficient. Please recharge to continue.</p> : null}
              </div>
            ) : null}
          </div>

          <div className="shrink-0 border-t border-slate-200 bg-white px-4 py-4 sm:px-6">
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground sm:justify-start"><ShieldCheck className="h-4 w-4 text-emerald-600" />Your booking details are secure</div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" className="flex-1 rounded-xl sm:flex-none" onClick={() => setBookingModalOpen(false)}>Cancel</Button>
                <Button type="button" className="flex-1 rounded-xl bg-gradient-to-r from-teal-700 to-cyan-700 px-6 shadow-[0_12px_24px_-14px_rgba(13,148,136,0.9)] hover:from-teal-800 hover:to-cyan-800 sm:flex-none" onClick={() => void handleSubmit()} disabled={submitting || !selectedDoctor || !selectedDate || !selectedTime}>{submitting ? "Booking..." : "Confirm Appointment"}</Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

    </DashboardLayout>
  );
}
