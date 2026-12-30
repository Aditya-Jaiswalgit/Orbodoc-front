import { useEffect, useState } from "react";
import {
  Building2,
  CalendarClock,
  Check,
  ChevronsUpDown,
  FileText,
  Loader2,
  Pill,
  Send,
  Share2,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  referralService,
  type DoctorSlot,
  type PatientPrescriptionOption,
  type ReferralUrgency,
  type TargetClinic,
  type TargetDoctor,
} from "@/services/api/referralService";

export interface ReferPatientTarget {
  id: string | number;
  name: string;
  patientCode?: string | null;
  appointmentId?: string | number | null;
  prescriptionId?: string | number | null;
}

interface ReferPatientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patient: ReferPatientTarget | null;
  onSuccess?: () => void;
}

const formatSlotLabel = (timeStr: string) => {
  const [hStr, mStr] = String(timeStr || "").split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${suffix}`;
};

const formatDoctorName = (name?: string | null) => {
  const cleaned = String(name || "").trim().replace(/^dr\.?\s*/i, "");
  return cleaned ? `Dr. ${cleaned}` : "";
};

const formatAppointmentLabel = (rx: PatientPrescriptionOption) => {
  const datePart = rx.appointment_date
    ? (() => {
        const parsed = new Date(`${rx.appointment_date.slice(0, 10)}T00:00:00`);
        if (Number.isNaN(parsed.getTime())) return rx.appointment_date;
        return parsed.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });
      })()
    : "";
  const timePart = rx.appointment_time ? formatSlotLabel(rx.appointment_time) : "";
  const dateTimePart = [datePart, timePart].filter(Boolean).join(", ");
  const doctorPart = formatDoctorName(rx.doctor_name);
  const diagnosisPart = String(rx.diagnosis || "").trim();
  return [dateTimePart, doctorPart, diagnosisPart].filter(Boolean).join(" · ") || "Consultation Prescription";
};

export function ReferPatientDialog({
  open,
  onOpenChange,
  patient,
  onSuccess,
}: ReferPatientDialogProps) {
  const { role } = useAuth();
  const isPatient = String(role || "").trim().toLowerCase().replace(/[\s-]+/g, "_") === "patient";
  const [clinics, setClinics] = useState<TargetClinic[]>([]);
  const [doctors, setDoctors] = useState<TargetDoctor[]>([]);
  const [slots, setSlots] = useState<DoctorSlot[]>([]);
  const [loadingClinics, setLoadingClinics] = useState(false);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [targetClinicId, setTargetClinicId] = useState("");
  const [targetDoctorId, setTargetDoctorId] = useState("any");
  const [suggestedDate, setSuggestedDate] = useState("");
  const [suggestedTime, setSuggestedTime] = useState("");
  const [urgency, setUrgency] = useState<ReferralUrgency>("routine");
  const [reason, setReason] = useState("");
  const [clinicalNotes, setClinicalNotes] = useState("");
  const [sharePatientDetails, setSharePatientDetails] = useState(true);
  const [shareMedicalHistory, setShareMedicalHistory] = useState(true);
  const [sharePrescriptions, setSharePrescriptions] = useState(true);
  const [patientConsent, setPatientConsent] = useState(false);
  const [rxOptions, setRxOptions] = useState<PatientPrescriptionOption[]>([]);
  const [loadingRxOptions, setLoadingRxOptions] = useState(false);
  const [rxLoadError, setRxLoadError] = useState("");
  const [selectedRxId, setSelectedRxId] = useState("all");
  const [rxDropdownOpen, setRxDropdownOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTargetClinicId("");
    setTargetDoctorId("any");
    setDoctors([]);
    setSlots([]);
    setSuggestedDate("");
    setSuggestedTime("");
    setUrgency("routine");
    setReason("");
    setClinicalNotes("");
    setSharePatientDetails(true);
    setShareMedicalHistory(true);
    setSharePrescriptions(true);
    setPatientConsent(false);
    setSelectedRxId(patient?.prescriptionId ? String(patient.prescriptionId) : "all");
    setRxDropdownOpen(false);
    setRxOptions([]);
    setRxLoadError("");

    const loadClinics = async () => {
      try {
        setLoadingClinics(true);
        const list = await referralService.getTargetClinics();
        setClinics(list);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Failed to load clinics");
      } finally {
        setLoadingClinics(false);
      }
    };
    void loadClinics();

    if (patient?.id && !patient?.prescriptionId) {
      const loadRx = async () => {
        try {
          setLoadingRxOptions(true);
          const list = await referralService.getPatientPrescriptions(patient.id);
          setRxOptions(list);
        } catch (err) {
          setRxOptions([]);
          setRxLoadError(err instanceof Error ? err.message : "Could not load prescriptions");
        } finally {
          setLoadingRxOptions(false);
        }
      };
      void loadRx();
    }
  }, [open, patient?.id, patient?.prescriptionId]);

  useEffect(() => {
    if (!open || !targetClinicId) {
      setDoctors([]);
      setTargetDoctorId("any");
      setSlots([]);
      setSuggestedTime("");
      return;
    }

    const loadDoctors = async () => {
      try {
        setLoadingDoctors(true);
        setTargetDoctorId("any");
        setSlots([]);
        setSuggestedTime("");
        const list = await referralService.getTargetDoctors(targetClinicId);
        setDoctors(list);
      } catch (err) {
        setDoctors([]);
        toast.error(err instanceof Error ? err.message : "Failed to load doctors");
      } finally {
        setLoadingDoctors(false);
      }
    };
    void loadDoctors();
  }, [open, targetClinicId]);

  useEffect(() => {
    if (!open || !targetDoctorId || targetDoctorId === "any" || !suggestedDate) {
      setSlots([]);
      setSuggestedTime("");
      return;
    }

    const loadSlots = async () => {
      try {
        setLoadingSlots(true);
        setSuggestedTime("");
        const list = await referralService.getDoctorFreeSlots(targetDoctorId, suggestedDate);
        setSlots(list);
      } catch (err) {
        setSlots([]);
        toast.error(err instanceof Error ? err.message : "Failed to load doctor slots");
      } finally {
        setLoadingSlots(false);
      }
    };
    void loadSlots();
  }, [open, targetDoctorId, suggestedDate]);

  const handleSubmit = async () => {
    if (!patient?.id) return;
    if (!targetClinicId) {
      toast.error("Please select a target clinic.");
      return;
    }
    if (!isPatient && !reason.trim()) {
      toast.error("Please enter a referral reason.");
      return;
    }
    if (!patientConsent) {
      toast.error(
        isPatient
          ? "Please confirm that you want to share your selected records."
          : "Please confirm patient verbal consent to send the referral.",
      );
      return;
    }

    try {
      setSubmitting(true);
      const pickedRx =
        selectedRxId !== "all"
          ? rxOptions.find((r) => String(r.id) === selectedRxId)
          : undefined;
      const effectiveRxId = patient.prescriptionId
        ? Number(patient.prescriptionId)
        : pickedRx
          ? Number(pickedRx.id)
          : null;
      const effectiveApptId = patient.appointmentId
        ? Number(patient.appointmentId)
        : pickedRx?.appointment_id
          ? Number(pickedRx.appointment_id)
          : null;

      const created = await referralService.createReferral({
        patient_id: pickedRx?.patient_id ? Number(pickedRx.patient_id) : Number(patient.id),
        to_clinic_id: Number(targetClinicId),
        to_doctor_id: targetDoctorId !== "any" ? Number(targetDoctorId) : null,
        source_appointment_id: effectiveApptId,
        source_prescription_id: effectiveRxId,
        suggested_date: suggestedDate || null,
        suggested_time: suggestedTime || null,
        share_patient_details: sharePatientDetails,
        share_medical_history: shareMedicalHistory,
        share_prescriptions: sharePrescriptions,
        patient_consent: patientConsent,
        reason: reason.trim() || "Patient shared records for consultation",
        clinical_notes: clinicalNotes.trim() || undefined,
        urgency,
      });

      toast.success(
        isPatient
          ? `Records shared (${created.referral_code})!`
          : `Referral ${created.referral_code} sent!`,
        {
          description: isPatient
            ? "Selected doctor/clinic has been notified."
            : "Patient and receiving clinic have been notified.",
        },
      );
      onOpenChange(false);
      onSuccess?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send referral");
    } finally {
      setSubmitting(false);
    }
  };

  const today = new Date().toISOString().slice(0, 10);
  const selectedDoctorObj = doctors.find((d) => String(d.id) === targetDoctorId);
  const shareOptions = [
    {
      id: "details",
      label: "Patient Details",
      desc: "Profile & allergies",
      icon: UserRound,
      checked: sharePatientDetails,
      onToggle: setSharePatientDetails,
    },
    {
      id: "history",
      label: "Medical History",
      desc: "Visits & lab reports",
      icon: FileText,
      checked: shareMedicalHistory,
      onToggle: setShareMedicalHistory,
    },
    {
      id: "rx",
      label: "Prescriptions",
      desc: patient?.prescriptionId ? "Selected appointment Rx" : "Current & past Rx",
      icon: Pill,
      checked: sharePrescriptions,
      onToggle: setSharePrescriptions,
    },
  ];

  const isReadyToSend = Boolean(targetClinicId && (isPatient || reason.trim()) && patientConsent);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92dvh] w-[calc(100vw-1.25rem)] max-w-[700px] flex-col gap-0 overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50 p-0 shadow-2xl [&>button]:right-4 [&>button]:top-4 [&>button]:z-20 [&>button]:flex [&>button]:h-8 [&>button]:w-8 [&>button]:items-center [&>button]:justify-center [&>button]:rounded-full [&>button]:bg-white/10 [&>button]:p-0 [&>button]:text-white [&>button]:opacity-100 [&>button]:ring-1 [&>button]:ring-white/20 [&>button]:transition hover:[&>button]:bg-white/20">
        {/* Modern Header */}
        <DialogHeader className="relative shrink-0 overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 px-6 py-5 pr-14 text-white">
          <div className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-teal-400/20 blur-3xl" />
          <div className="pointer-events-none absolute bottom-0 left-1/4 h-16 w-48 rounded-full bg-emerald-400/10 blur-2xl" />
          <div className="relative flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-emerald-500 text-slate-950 shadow-lg shadow-teal-950/40">
              <Share2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-lg font-bold leading-6 tracking-tight text-white">
                {isPatient ? "Share My Medical Records" : "Refer Patient"}
              </DialogTitle>
              <DialogDescription className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-300">
                <span className="font-semibold text-white">{patient?.name || "Patient"}</span>
                {patient?.patientCode ? (
                  <Badge className="rounded-full border border-teal-300/25 bg-teal-400/15 px-2 py-0 text-[10px] font-semibold text-teal-200 hover:bg-teal-400/15">
                    {patient.patientCode}
                  </Badge>
                ) : null}
                {patient?.prescriptionId ? (
                  <Badge className="rounded-full border border-emerald-300/25 bg-emerald-400/15 px-2 py-0 text-[10px] font-semibold text-emerald-200 hover:bg-emerald-400/15">
                    Specific Prescription Attached
                  </Badge>
                ) : null}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
          {/* Destination Card */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Building2 className="h-3.5 w-3.5 text-teal-600" />
                  Target Clinic <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={targetClinicId}
                  onValueChange={setTargetClinicId}
                  disabled={loadingClinics}
                >
                  <SelectTrigger className="h-10 rounded-xl border-slate-200 bg-slate-50/60 focus:ring-teal-500/20">
                    <SelectValue placeholder={loadingClinics ? "Loading clinics..." : "Select clinic"} />
                  </SelectTrigger>
                  <SelectContent>
                    {clinics.map((clinic) => (
                      <SelectItem key={clinic.id} value={String(clinic.id)}>
                        {clinic.name}
                        {clinic.city ? ` — ${clinic.city}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Stethoscope className="h-3.5 w-3.5 text-teal-600" />
                  Target Doctor
                  <span className="font-normal text-slate-400">(Optional)</span>
                </Label>
                <Select
                  value={targetDoctorId}
                  onValueChange={setTargetDoctorId}
                  disabled={!targetClinicId || loadingDoctors}
                >
                  <SelectTrigger className="h-10 rounded-xl border-slate-200 bg-slate-50/60 focus:ring-teal-500/20">
                    <SelectValue
                      placeholder={
                        loadingDoctors
                          ? "Loading doctors..."
                          : !targetClinicId
                            ? "Select clinic first"
                            : "Any available doctor"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">Any available doctor</SelectItem>
                    {doctors.map((doctor) => (
                      <SelectItem key={doctor.id} value={String(doctor.id)}>
                        Dr. {doctor.full_name}
                        {doctor.specialization ? ` (${doctor.specialization})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Preferred Slot Dropdown */}
            {targetDoctorId !== "any" ? (
              <div className="mt-4 rounded-xl border border-teal-100 bg-gradient-to-br from-teal-50/70 to-emerald-50/40 p-3.5">
                <div className="mb-2.5 flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600/10 text-teal-700">
                    <CalendarClock className="h-4 w-4" />
                  </div>
                  <p className="text-xs font-semibold text-teal-950">
                    Preferred Slot
                    {selectedDoctorObj ? ` · Dr. ${selectedDoctorObj.full_name}` : ""}
                    <span className="ml-1 font-normal text-teal-700/80">(Optional)</span>
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-[11px] font-medium text-teal-900">Date</Label>
                    <Input
                      type="date"
                      min={today}
                      value={suggestedDate}
                      onChange={(e) => setSuggestedDate(e.target.value)}
                      className="h-10 rounded-xl border-teal-200 bg-white text-xs shadow-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-[11px] font-medium text-teal-900">Time Slot</Label>
                    <Select
                      value={suggestedTime || "none"}
                      onValueChange={(value) => setSuggestedTime(value === "none" ? "" : value)}
                      disabled={!suggestedDate || loadingSlots || slots.length === 0}
                    >
                      <SelectTrigger className="h-10 rounded-xl border-teal-200 bg-white text-xs shadow-none focus:ring-teal-500/20">
                        <SelectValue
                          placeholder={
                            !suggestedDate
                              ? "Select date first"
                              : loadingSlots
                                ? "Loading slots..."
                                : slots.length === 0
                                  ? "No slots available"
                                  : "Select free time slot"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent className="max-h-60">
                        <SelectItem value="none">No preferred slot</SelectItem>
                        {slots.map((slot) => (
                          <SelectItem
                            key={slot.time}
                            value={slot.time}
                            disabled={!slot.available}
                          >
                            <span className="flex items-center gap-2">
                              <span
                                className={cn(
                                  "h-2 w-2 rounded-full",
                                  slot.available ? "bg-emerald-500" : "bg-slate-300",
                                )}
                              />
                              <span className={!slot.available ? "line-through text-slate-400" : ""}>
                                {formatSlotLabel(slot.time)}
                              </span>
                              {!slot.available ? (
                                <span className="text-[10px] text-slate-400">(Booked)</span>
                              ) : null}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                {loadingSlots ? (
                  <p className="mt-2 flex items-center gap-1.5 text-[11px] text-teal-700">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Checking doctor availability...
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Clinical Info Card */}
          <div className="space-y-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <div className="grid gap-3.5 sm:grid-cols-[1fr_190px]">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">
                  {isPatient ? "Purpose / Reason" : "Referral Reason"}{" "}
                  {!isPatient ? <span className="text-red-500">*</span> : <span className="font-normal text-slate-400">(Optional)</span>}
                </Label>
                <Input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={isPatient ? "e.g. Second opinion / follow-up" : "e.g. Cardiology evaluation / ECG review"}
                  className="h-10 rounded-xl border-slate-200 bg-slate-50/60 focus-visible:ring-teal-500/20"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">Urgency</Label>
                <Select value={urgency} onValueChange={(v) => setUrgency(v as ReferralUrgency)}>
                  <SelectTrigger className="h-10 rounded-xl border-slate-200 bg-slate-50/60 focus:ring-teal-500/20">
                    <SelectValue placeholder="Select urgency" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="routine">
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-emerald-500" />
                        Routine
                      </span>
                    </SelectItem>
                    <SelectItem value="urgent">
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-red-500" />
                        Urgent
                      </span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">
                Clinical Notes
                <span className="ml-1 font-normal text-slate-400">(Optional)</span>
              </Label>
              <Textarea
                rows={2}
                value={clinicalNotes}
                onChange={(e) => setClinicalNotes(e.target.value)}
                placeholder="Key findings, symptoms, current medications, or special instructions..."
                className="resize-none rounded-xl border-slate-200 bg-slate-50/60 focus-visible:ring-teal-500/20"
              />
            </div>
          </div>

          {/* Share Records Cards */}
          <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-700">Records to Share</p>
              {patient?.prescriptionId ? (
                <Badge className="border-teal-200 bg-teal-50 text-[10px] font-semibold text-teal-700 hover:bg-teal-50">
                  Specific Prescription Attached
                </Badge>
              ) : null}
            </div>

            {!patient?.prescriptionId ? (
              <div className="space-y-1.5">
                <Label className="text-[11px] font-medium text-slate-600">
                  Specific Appointment / Prescription
                  <span className="ml-1 font-normal text-slate-400">(Optional)</span>
                </Label>
                <Popover open={rxDropdownOpen} onOpenChange={setRxDropdownOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      disabled={loadingRxOptions}
                      className="flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3 text-left text-xs text-slate-800 transition hover:border-teal-300 focus:outline-none focus:ring-2 focus:ring-teal-500/20 disabled:opacity-60"
                    >
                      <span className="min-w-0 flex-1 truncate">
                        {loadingRxOptions
                          ? "Loading prescriptions..."
                          : selectedRxId === "all"
                            ? "All prescriptions"
                            : (() => {
                                const found = rxOptions.find((r) => String(r.id) === selectedRxId);
                                return found ? formatAppointmentLabel(found) : "All prescriptions";
                              })()}
                      </span>
                      <ChevronsUpDown className="h-4 w-4 shrink-0 text-slate-400" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent
                    align="start"
                    sideOffset={6}
                    className="w-[var(--radix-popover-trigger-width)] min-w-[260px] p-0"
                  >
                    <Command>
                      <CommandInput placeholder="Search by date, time, doctor or diagnosis..." className="text-xs" />
                      <CommandList className="max-h-60 overflow-y-auto">
                        <CommandEmpty>No matching prescription found.</CommandEmpty>
                        <CommandGroup>
                          <CommandItem
                            value="all prescriptions"
                            onSelect={() => {
                              setSelectedRxId("all");
                              setRxDropdownOpen(false);
                            }}
                            className="text-xs"
                          >
                            <Check
                              className={cn(
                                "mr-2 h-3.5 w-3.5 shrink-0",
                                selectedRxId === "all" ? "opacity-100 text-teal-600" : "opacity-0",
                              )}
                            />
                            All prescriptions
                          </CommandItem>
                          {rxOptions.map((rx) => {
                            const label = formatAppointmentLabel(rx);
                            const active = selectedRxId === String(rx.id);
                            return (
                              <CommandItem
                                key={rx.id}
                                value={label}
                                onSelect={() => {
                                  setSelectedRxId(String(rx.id));
                                  setSharePrescriptions(true);
                                  setRxDropdownOpen(false);
                                }}
                                className="text-xs"
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-3.5 w-3.5 shrink-0",
                                    active ? "opacity-100 text-teal-600" : "opacity-0",
                                  )}
                                />
                                <span className="truncate">{label}</span>
                              </CommandItem>
                            );
                          })}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                {!loadingRxOptions && rxLoadError ? (
                  <p className="text-[11px] text-red-600">{rxLoadError}</p>
                ) : !loadingRxOptions && rxOptions.length === 0 ? (
                  <p className="text-[11px] text-slate-500">
                    No appointment prescriptions found for this patient yet.
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="grid gap-2.5 sm:grid-cols-3">
              {shareOptions.map((opt) => {
                const Icon = opt.icon;
                return (
                  <label
                    key={opt.id}
                    className={cn(
                      "flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition-all",
                      opt.checked
                        ? "border-teal-300 bg-teal-50/60 shadow-sm shadow-teal-600/5"
                        : "border-slate-200 bg-slate-50/40 hover:bg-slate-50",
                    )}
                  >
                    <Checkbox
                      checked={opt.checked}
                      onCheckedChange={(v) => opt.onToggle(Boolean(v))}
                      className="mt-0.5 data-[state=checked]:border-teal-600 data-[state=checked]:bg-teal-600"
                    />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                        <Icon className="h-3.5 w-3.5 text-teal-600" />
                        {opt.label}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{opt.desc}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Verbal Consent Strip */}
          <label
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-all",
              patientConsent
                ? "border-emerald-300 bg-emerald-50/80"
                : "border-amber-200/90 bg-amber-50/60 hover:bg-amber-50",
            )}
          >
            <Checkbox
              checked={patientConsent}
              onCheckedChange={(v) => setPatientConsent(Boolean(v))}
              className="mt-0.5 data-[state=checked]:border-emerald-600 data-[state=checked]:bg-emerald-600"
            />
            <div className="flex-1">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                <ShieldCheck
                  className={cn(
                    "h-4 w-4",
                    patientConsent ? "text-emerald-600" : "text-amber-600",
                  )}
                />
                {isPatient
                  ? "I voluntarily agree to share my selected records *"
                  : "Patient has given verbal consent to share records *"}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-600">
                {isPatient
                  ? "You can stop sharing anytime from My Referrals."
                  : "Consent is logged with your ID. Patient & receiver get instant notification and email."}
              </p>
            </div>
          </label>
        </div>

        {/* Sticky Modern Footer */}
        <div className="flex shrink-0 flex-col gap-2.5 border-t border-slate-200 bg-white px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-[11px] text-slate-500">
            {isReadyToSend ? (
              <span className="flex items-center gap-1.5 font-medium text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Ready to send referral
              </span>
            ) : (
              "Select clinic, enter reason & confirm consent to send"
            )}
          </p>
          <div className="flex items-center justify-end gap-2.5">
            <Button
              type="button"
              permissionIgnore
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
              className="h-10 rounded-xl border-slate-200 px-4 text-slate-700 shadow-none hover:bg-slate-100"
            >
              Cancel
            </Button>
            <Button
              type="button"
              permissionIgnore
              onClick={() => void handleSubmit()}
              disabled={submitting}
              className={cn(
                "h-10 gap-2 rounded-xl px-5 font-semibold text-white shadow-md transition-all",
                isReadyToSend
                  ? "bg-gradient-to-r from-teal-600 to-emerald-600 shadow-teal-600/25 hover:from-teal-700 hover:to-emerald-700"
                  : "bg-slate-400 shadow-none hover:bg-slate-500",
              )}
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              {submitting
                ? "Sending..."
                : isPatient
                  ? "Share Records"
                  : "Send Referral"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
