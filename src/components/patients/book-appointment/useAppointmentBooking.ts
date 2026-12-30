import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";

import { API_ROOT } from "@/config/api";
import { useToast } from "@/hooks/use-toast";
import type {
  ConsultationMode,
  DoctorOption,
  VideoPricingPreview,
} from "@/components/patients/book-appointment/types";

export function useAppointmentBooking(
  open: boolean,
  clinicId?: string | number | null,
  patientId?: string | number | null,
) {
  const { toast } = useToast();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedTime, setSelectedTime] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState("");
  const [doctorSearch, setDoctorSearch] = useState("");
  const [doctorPopoverOpen, setDoctorPopoverOpen] = useState(false);
  const [consultationMode, setConsultationMode] = useState<ConsultationMode>("in_person");
  const [symptoms, setSymptoms] = useState("");
  const [notes, setNotes] = useState("");
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [loadingWalletPreview, setLoadingWalletPreview] = useState(false);
  const [walletPreview, setWalletPreview] = useState<VideoPricingPreview | null>(null);
  const [walletPreviewReloadKey, setWalletPreviewReloadKey] = useState(0);

  useEffect(() => {
    if (open) return;
    setSelectedDate(undefined);
    setSelectedTime("");
    setSelectedDoctor("");
    setDoctorSearch("");
    setConsultationMode("in_person");
    setSymptoms("");
    setNotes("");
    setAvailableSlots([]);
    setWalletPreview(null);
    setWalletPreviewReloadKey(0);
  }, [open]);

  useEffect(() => {
    if (!selectedDate) return;
    if (selectedDate >= today) return;
    setSelectedDate(new Date());
  }, [selectedDate, today]);

  const filteredDoctors = useMemo(() => {
    const query = doctorSearch.trim().toLowerCase();
    if (!query) return doctors;
    return doctors.filter((doctor) => {
      const name = String(doctor.name || "").toLowerCase();
      const department = String(doctor.department || "").toLowerCase();
      return name.includes(query) || department.includes(query);
    });
  }, [doctorSearch, doctors]);

  useEffect(() => {
    if (!open) return;
    const fetchDoctors = async () => {
      setLoadingDoctors(true);
      try {
        const token = sessionStorage.getItem("token");
        const targetClinicId = String(clinicId ?? (sessionStorage.getItem("clinic_id") || "1"));
        const response = await fetch(`${API_ROOT}/staff/doctors?clinic_id=${encodeURIComponent(targetClinicId)}`, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });
        const result = await response.json();
        if (!response.ok || !result?.success) {
          throw new Error(result?.message || "Failed to fetch doctors");
        }
        const rows = Array.isArray(result?.data?.doctors)
          ? result.data.doctors
          : Array.isArray(result?.data)
            ? result.data
            : Array.isArray(result?.doctors)
              ? result.doctors
              : [];
        setDoctors(rows.map((doctor) => ({
          id: String(doctor.id ?? ""),
          name: String(doctor.full_name ?? doctor.name ?? ""),
          department: String(doctor.department ?? doctor.specialization ?? ""),
          doctorType: String(doctor.doctor_type ?? ""),
          consultationFee:
            doctor.consultation_fee == null ? 0 : Number(doctor.consultation_fee),
          videoRatePerMinute:
            doctor.video_rate_per_minute == null
              ? 0
              : Number(doctor.video_rate_per_minute),
          availableDays: String(doctor.available_days ?? doctor.availableDays ?? ""),
          isDoctor:
            String(doctor.role_name || "").trim().toLowerCase() === "doctor" ||
            Number(doctor.is_doctor ?? 0) === 1,
          isVideoEnabled:
            (String(doctor.role_name || "").trim().toLowerCase() === "doctor" ||
              Number(doctor.is_doctor ?? 0) === 1) &&
            Number(doctor.is_video_enabled ?? 0) === 1,
        })));
      } catch (error) {
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to load doctors",
          variant: "destructive",
        });
      } finally {
        setLoadingDoctors(false);
      }
    };
    void fetchDoctors();
  }, [clinicId, open, toast]);

  useEffect(() => {
    if (!open || !selectedDoctor || !selectedDate) {
      setAvailableSlots([]);
      return;
    }
    const fetchSlots = async () => {
      setLoadingSlots(true);
      try {
        const token = sessionStorage.getItem("token");
        const targetClinicId = String(clinicId ?? sessionStorage.getItem("clinic_id") ?? "").trim();
        const params = new URLSearchParams({
          doctor_id: selectedDoctor,
          date: format(selectedDate, "yyyy-MM-dd"),
        });
        if (targetClinicId) {
          params.append("clinic_id", targetClinicId);
        }
        if (consultationMode) {
          params.append("consultation_mode", consultationMode);
        }
        const response = await fetch(
          `${API_ROOT}/appointments/slots?${params.toString()}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
        );
        const result = await response.json();
        if (!response.ok || !result?.success) {
          throw new Error(result?.message || "Failed to fetch slots");
        }
        const payloadData = result?.data || result;
        if (payloadData?.is_on_leave || payloadData?.day_closed) {
          setAvailableSlots([]);
          setSelectedTime("");
          toast({
            title: payloadData.is_on_leave ? "Doctor on leave" : "Doctor unavailable",
            description: payloadData.message || (payloadData.is_on_leave ? "Doctor is on approved leave on this date." : "Doctor is not scheduled on this day."),
            variant: "destructive",
          });
          return;
        }
        const slots = Array.isArray(result?.data?.slots)
          ? result.data.slots
          : Array.isArray(result?.slots)
            ? result.slots
            : Array.isArray(result?.data)
              ? result.data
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
        setAvailableSlots(freeSlots);
        if (selectedTime && !freeSlots.includes(selectedTime)) setSelectedTime("");
      } catch (error) {
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Failed to load time slots",
          variant: "destructive",
        });
      } finally {
        setLoadingSlots(false);
      }
    };
    void fetchSlots();
  }, [consultationMode, open, selectedDate, selectedDoctor, selectedTime, toast]);

  useEffect(() => {
    if (!open || !selectedDoctor || !patientId || consultationMode !== "video") {
      setWalletPreview(null);
      setLoadingWalletPreview(false);
      return;
    }

    let active = true;

    const fetchWalletPreview = async () => {
      setLoadingWalletPreview(true);
      try {
        const token = sessionStorage.getItem("token");
        const targetClinicId = String(
          clinicId ?? (sessionStorage.getItem("clinic_id") || "1"),
        );
        const response = await fetch(
          `${API_ROOT}/appointments/video-pricing-preview?clinic_id=${encodeURIComponent(targetClinicId)}&doctor_id=${encodeURIComponent(selectedDoctor)}&patient_id=${encodeURIComponent(String(patientId))}&consultation_mode=${encodeURIComponent(consultationMode)}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
        );
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result?.success) {
          throw new Error(result?.message || "Failed to load wallet preview");
        }
        if (!active) return;
        setWalletPreview((result?.data?.pricing ?? null) as VideoPricingPreview | null);
      } catch (error) {
        if (!active) return;
        setWalletPreview(null);
        toast({
          title: "Error",
          description:
            error instanceof Error ? error.message : "Failed to load wallet preview",
          variant: "destructive",
        });
      } finally {
        if (active) setLoadingWalletPreview(false);
      }
    };

    void fetchWalletPreview();
    return () => {
      active = false;
    };
  }, [clinicId, consultationMode, open, patientId, selectedDoctor, toast, walletPreviewReloadKey]);

  const slotLabelMap = useMemo(
    () =>
      new Map(
        availableSlots.map((time) => [time, format(new Date(`1970-01-01T${time}`), "hh:mm a")]),
      ),
    [availableSlots],
  );

  const selectedDoctorInfo = doctors.find((doctor) => doctor.id === selectedDoctor);
  const isIndependentDoctor =
    String(selectedDoctorInfo?.doctorType || "").toLowerCase() ===
    "independent_doctor";
  const isVideoEnabled =
    selectedDoctorInfo?.isDoctor === true &&
    selectedDoctorInfo?.isVideoEnabled === true;

  useEffect(() => {
    if (!open || !selectedDoctorInfo) return;

    if (isIndependentDoctor && isVideoEnabled) {
      setConsultationMode("video");
      return;
    }

    if (!isVideoEnabled && consultationMode === "video") {
      setConsultationMode("in_person");
    }
  }, [
    consultationMode,
    isIndependentDoctor,
    isVideoEnabled,
    open,
    selectedDoctorInfo,
  ]);

  const hasInsufficientWallet =
    false;

  const refreshWalletPreview = () =>
    setWalletPreviewReloadKey((current) => current + 1);

  return {
    availableSlots,
    consultationMode,
    doctorPopoverOpen,
    doctorSearch,
    doctors,
    filteredDoctors,
    loadingDoctors,
    loadingSlots,
    loadingWalletPreview,
    notes,
    selectedDate,
    selectedDoctor,
    selectedDoctorInfo,
    selectedTime,
    isIndependentDoctor,
    setConsultationMode,
    setDoctorPopoverOpen,
    setDoctorSearch,
    setNotes,
    setSelectedDate,
    setSelectedDoctor,
    setSelectedTime,
    setSymptoms,
    slotLabelMap,
    symptoms,
    walletPreview,
    hasInsufficientWallet,
    refreshWalletPreview,
  };
}
