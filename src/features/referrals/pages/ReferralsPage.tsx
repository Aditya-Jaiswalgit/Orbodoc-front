import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  Eye,
  FileText,
  Loader2,
  Pill,
  Printer,
  Search,
  Share2,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useAuth } from "@/contexts/AuthContext";
import { useObjectPermission } from "@/features/permissions/useObjectPermission";
import { ReferPatientDialog } from "@/components/patients/ReferPatientDialog";
import { PatientDocumentsCard } from "@/components/patients/PatientDocumentsCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  LabReportsSection,
  PatientSummarySection,
  VisitHistorySection,
} from "@/components/patients/medical-history/sections";
import type { HistoryPayload } from "@/components/patients/medical-history/types";
import {
  referralService,
  type DoctorSlot,
  type ReferralDetailPayload,
  type ReferralItem,
  type TargetDoctor,
} from "@/services/api/referralService";

const STATUS_BADGE_MAP: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  accepted: "bg-blue-50 text-blue-700 border-blue-200",
  booked: "bg-teal-50 text-teal-700 border-teal-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  declined: "bg-red-50 text-red-700 border-red-200",
};

const formatSlotLabel = (timeStr: string) => {
  const [hStr, mStr] = String(timeStr || "").split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${suffix}`;
};

const formatDateTime = (value?: string | null) => {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function ReferralsPage() {
  const { role, user } = useAuth();
  const referralAccess = useObjectPermission("referrals");
  const normalizedRole = String(role || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  const isPatient = normalizedRole === "patient";
  const patientUserId = (user as { id?: number; userId?: number } | null)?.userId ?? (user as { id?: number; userId?: number } | null)?.id ?? null;
  const patientUserName =
    (user as { full_name?: string; fullName?: string; name?: string } | null)?.full_name ||
    (user as { full_name?: string; fullName?: string; name?: string } | null)?.fullName ||
    (user as { full_name?: string; fullName?: string; name?: string } | null)?.name ||
    "Patient";
  const [selfShareOpen, setSelfShareOpen] = useState(false);

  const [direction, setDirection] = useState<"incoming" | "outgoing">("incoming");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [referrals, setReferrals] = useState<ReferralItem[]>([]);
  const [loading, setLoading] = useState(true);

  // View Records dialog
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detail, setDetail] = useState<ReferralDetailPayload | null>(null);
  const [previewReportId, setPreviewReportId] = useState<string | null>(null);

  // Decline dialog
  const [declineTarget, setDeclineTarget] = useState<ReferralItem | null>(null);
  const [declineReason, setDeclineReason] = useState("");
  const [statusSubmitting, setStatusSubmitting] = useState(false);

  // Book Appointment dialog
  const [bookTarget, setBookTarget] = useState<ReferralItem | null>(null);
  const [targetDoctors, setTargetDoctors] = useState<TargetDoctor[]>([]);
  const [bookDoctorId, setBookDoctorId] = useState("");
  const [bookDate, setBookDate] = useState("");
  const [bookTime, setBookTime] = useState("");
  const [bookSlots, setBookSlots] = useState<DoctorSlot[]>([]);
  const [loadingBookSlots, setLoadingBookSlots] = useState(false);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);

  const loadReferrals = useCallback(async () => {
    try {
      setLoading(true);
      const list = await referralService.listReferrals({
        direction: isPatient ? "incoming" : direction,
        status: statusFilter,
        search: searchQuery,
      });
      setReferrals(list);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load referrals");
    } finally {
      setLoading(false);
    }
  }, [direction, isPatient, searchQuery, statusFilter]);

  useEffect(() => {
    void loadReferrals();
  }, [loadReferrals]);

  const openRecords = async (item: ReferralItem) => {
    try {
      setDetailOpen(true);
      setDetailLoading(true);
      setPreviewReportId(null);
      const payload = await referralService.getReferralDetail(item.id);
      setDetail(payload);
    } catch (err) {
      setDetailOpen(false);
      toast.error(err instanceof Error ? err.message : "Failed to load referral records");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleStatusUpdate = async (
    item: ReferralItem,
    nextStatus: "accepted" | "declined" | "completed",
    reason?: string,
  ) => {
    try {
      setStatusSubmitting(true);
      await referralService.updateReferralStatus(item.id, nextStatus, reason);
      toast.success(`Referral ${item.referral_code} marked as ${nextStatus}.`);
      setDeclineTarget(null);
      setDeclineReason("");
      void loadReferrals();
      if (detail?.referral?.id === item.id) {
        setDetail((prev) =>
          prev ? { ...prev, referral: { ...prev.referral, status: nextStatus, decline_reason: reason || null } } : prev,
        );
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update status");
    } finally {
      setStatusSubmitting(false);
    }
  };

  const openBookDialog = async (item: ReferralItem) => {
    setBookTarget(item);
    setBookDoctorId(item.to_doctor_id ? String(item.to_doctor_id) : "");
    setBookDate(item.suggested_date || new Date().toISOString().slice(0, 10));
    setBookTime(item.suggested_time || "");
    setBookSlots([]);
    try {
      const list = await referralService.getTargetDoctors(item.to_clinic_id);
      setTargetDoctors(list);
      if (!item.to_doctor_id && list.length === 1) {
        setBookDoctorId(String(list[0].id));
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load clinic doctors");
    }
  };

  useEffect(() => {
    if (!bookTarget || !bookDoctorId || !bookDate) {
      setBookSlots([]);
      return;
    }
    const fetchSlots = async () => {
      try {
        setLoadingBookSlots(true);
        const list = await referralService.getDoctorFreeSlots(bookDoctorId, bookDate);
        setBookSlots(list);
      } catch {
        setBookSlots([]);
      } finally {
        setLoadingBookSlots(false);
      }
    };
    void fetchSlots();
  }, [bookTarget, bookDoctorId, bookDate]);

  const confirmBooking = async () => {
    if (!bookTarget || !bookDoctorId || !bookDate || !bookTime) {
      toast.error("Select doctor, date, and an available slot.");
      return;
    }
    try {
      setBookingSubmitting(true);
      await referralService.bookFromReferral(bookTarget.id, {
        doctor_id: Number(bookDoctorId),
        appointment_date: bookDate,
        appointment_time: bookTime,
      });
      toast.success("Referral accepted and appointment booked! Patient notified.");
      setBookTarget(null);
      setDetailOpen(false);
      void loadReferrals();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to book appointment");
    } finally {
      setBookingSubmitting(false);
    }
  };

  const historyForSections: HistoryPayload | null = detail
    ? {
        patient: detail.patient || {
          full_name: detail.referral.patient_name,
          patient_code: detail.referral.patient_code,
        },
        visits: detail.visits || [],
        labReports: detail.labReports || [],
      }
    : null;

  return (
    <DashboardLayout>
      <div className="min-w-0 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
              <Share2 className="h-6 w-6 text-teal-600" />
              {isPatient ? "My Referrals" : "Patient Referrals"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {isPatient
                ? "Share your medical history and prescriptions with any doctor or view your referrals."
                : "Doctor-to-doctor and clinic-to-clinic referrals with shared history & prescriptions."}
            </p>
          </div>
          {isPatient ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                permissionIgnore
                onClick={() => setSelfShareOpen(true)}
                className="gap-2 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 text-white shadow-sm hover:from-teal-700 hover:to-emerald-700"
              >
                <Share2 className="h-4 w-4" />
                Share with Doctor
              </Button>
            </div>
          ) : null}
        </div>

        <Card>
          <CardContent className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
            {!isPatient ? (
              <Tabs value={direction} onValueChange={(v) => setDirection(v as "incoming" | "outgoing")}>
                <TabsList>
                  <TabsTrigger value="incoming">Incoming</TabsTrigger>
                  <TabsTrigger value="outgoing">Outgoing</TabsTrigger>
                </TabsList>
              </Tabs>
            ) : (
              <div />
            )}

            <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:justify-end">
              <div className="relative w-full sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search patient, code, reason..."
                  className="pl-9"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-44">
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="accepted">Accepted</SelectItem>
                  <SelectItem value="booked">Booked</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="declined">Declined</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading referrals...
          </div>
        ) : referrals.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center text-sm text-muted-foreground">
              No {isPatient ? "" : `${direction} `}referrals found.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {referrals.map((item) => {
              const isIncomingActionable =
                !isPatient && direction === "incoming" && item.status !== "declined" && item.status !== "completed";
              return (
                <Card key={item.id} className="overflow-hidden border-slate-200/90">
                  <CardContent className="space-y-3 p-4 sm:p-5">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-slate-900">{item.patient_name}</h3>
                          <Badge variant="outline" className="text-[11px]">
                            {item.referral_code}
                          </Badge>
                          {item.patient_code ? (
                            <span className="text-xs text-muted-foreground">{item.patient_code}</span>
                          ) : null}
                          {item.urgency === "urgent" ? (
                            <Badge variant="destructive" className="gap-1 text-[10px]">
                              <AlertTriangle className="h-3 w-3" />
                              URGENT
                            </Badge>
                          ) : null}
                          <Badge className={`border text-[10px] uppercase ${STATUS_BADGE_MAP[item.status] || ""}`}>
                            {item.status}
                          </Badge>
                        </div>

                        <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
                          <span className="font-medium">
                            {item.is_patient_shared
                              ? `Patient (${item.patient_name})`
                              : `${item.from_doctor_name ? `Dr. ${item.from_doctor_name} · ` : ""}${item.from_clinic_name}`}
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 text-teal-600" />
                          <span className="font-medium text-teal-800">
                            {item.to_doctor_name ? `Dr. ${item.to_doctor_name} · ` : ""}
                            {item.to_clinic_name}
                          </span>
                        </p>
                      </div>
                      <p className="shrink-0 text-[11px] text-muted-foreground">
                        {formatDateTime(item.created_at)}
                      </p>
                    </div>

                    <div className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
                      <span className="font-semibold">Reason:</span> {item.reason}
                      {item.clinical_notes ? (
                        <p className="mt-1 text-xs text-slate-600">{item.clinical_notes}</p>
                      ) : null}
                      {item.suggested_date ? (
                        <p className="mt-1 flex items-center gap-1 text-xs font-medium text-teal-700">
                          <CalendarClock className="h-3.5 w-3.5" />
                          Suggested slot: {item.suggested_date}
                          {item.suggested_time ? ` at ${formatSlotLabel(item.suggested_time)}` : ""}
                        </p>
                      ) : null}
                      {item.decline_reason ? (
                        <p className="mt-1 text-xs font-medium text-red-600">
                          Decline reason: {item.decline_reason}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex flex-wrap gap-1.5 text-[11px]">
                        {item.share_patient_details ? (
                          <Badge variant="secondary">Patient Details</Badge>
                        ) : null}
                        {item.share_medical_history ? (
                          <Badge variant="secondary">Medical History</Badge>
                        ) : null}
                        {item.share_prescriptions ? (
                          <Badge variant="secondary">Prescriptions</Badge>
                        ) : null}
                        {item.patient_consent ? (
                          item.is_patient_shared ? (
                            <Badge variant="outline" className="border-sky-200 bg-sky-50 text-sky-700">
                              Patient Self-Shared
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">
                              Verbal Consent
                            </Badge>
                          )
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {isPatient || referralAccess.canView ? (
                          <Button permissionIgnore variant="outline" size="sm" onClick={() => void openRecords(item)}>
                            <Eye className="mr-1.5 h-3.5 w-3.5" />
                            View Records
                          </Button>
                        ) : null}

                        {isPatient && (item.status === "pending" || item.status === "accepted") ? (
                          <Button
                            permissionIgnore
                            variant="outline"
                            size="sm"
                            className="text-red-600 hover:bg-red-50 hover:text-red-700"
                            onClick={() => void handleStatusUpdate(item, "declined", "Revoked by patient")}
                          >
                            <XCircle className="mr-1.5 h-3.5 w-3.5" />
                            Stop Sharing
                          </Button>
                        ) : null}

                        {isIncomingActionable && referralAccess.canEdit && item.status === "pending" ? (
                          <>
                            <Button
                              permissionObject="referrals"
                              permissionAction="edit"
                              variant="outline"
                              size="sm"
                              onClick={() => void handleStatusUpdate(item, "accepted")}
                            >
                              <CheckCircle2 className="mr-1.5 h-3.5 w-3.5 text-blue-600" />
                              Accept
                            </Button>
                            <Button
                              permissionObject="referrals"
                              permissionAction="edit"
                              variant="outline"
                              size="sm"
                              className="text-red-600 hover:bg-red-50 hover:text-red-700"
                              onClick={() => {
                                setDeclineTarget(item);
                                setDeclineReason("");
                              }}
                            >
                              <XCircle className="mr-1.5 h-3.5 w-3.5" />
                              Decline
                            </Button>
                          </>
                        ) : null}

                        {isIncomingActionable && referralAccess.canEdit && (item.status === "pending" || item.status === "accepted") ? (
                          <Button
                            permissionObject="referrals"
                            permissionAction="edit"
                            size="sm"
                            className="bg-teal-600 text-white hover:bg-teal-700"
                            onClick={() => void openBookDialog(item)}
                          >
                            <CalendarCheck className="mr-1.5 h-3.5 w-3.5" />
                            Accept & Book
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* View Shared Records Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="flex h-[calc(100dvh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-5xl flex-col gap-0 overflow-hidden rounded-2xl border-0 bg-slate-50 p-0 [&>button]:right-4 [&>button]:top-4 [&>button]:z-20 [&>button]:flex [&>button]:h-8 [&>button]:w-8 [&>button]:items-center [&>button]:justify-center [&>button]:rounded-full [&>button]:bg-white/10 [&>button]:p-0 [&>button]:text-white [&>button]:opacity-100 [&>button]:ring-1 [&>button]:ring-white/20 hover:[&>button]:bg-white/20">
          <DialogHeader className="shrink-0 bg-slate-950 px-5 py-4 text-white">
            <DialogTitle className="flex flex-wrap items-center gap-2 text-lg text-white">
              <FileText className="h-5 w-5 text-teal-400" />
              Referral {detail?.referral?.referral_code || ""} — {detail?.referral?.patient_name || ""}
            </DialogTitle>
            {detail?.referral ? (
              <DialogDescription className="text-slate-300">
                From{" "}
                {detail.referral.is_patient_shared
                  ? `Patient (${detail.referral.patient_name})`
                  : `${detail.referral.from_doctor_name ? `Dr. ${detail.referral.from_doctor_name} · ` : ""}${detail.referral.from_clinic_name}`}{" "}
                →{" "}
                {detail.referral.to_doctor_name ? `Dr. ${detail.referral.to_doctor_name} · ` : ""}
                {detail.referral.to_clinic_name}
              </DialogDescription>
            ) : null}
          </DialogHeader>

          {detailLoading || !detail ? (
            <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-teal-600" />
              Loading shared patient records...
            </div>
          ) : (
            <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5">
              <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-4 text-sm">
                <p className="font-semibold text-teal-950">Referral Reason: {detail.referral.reason}</p>
                {detail.referral.clinical_notes ? (
                  <p className="mt-1 text-teal-900/90">{detail.referral.clinical_notes}</p>
                ) : null}
                {detail.patient?.phone || detail.patient?.email ? (
                  <p className="mt-2 text-xs text-teal-800">
                    Contact: {[detail.patient.phone, detail.patient.email].filter(Boolean).join(" · ")}
                  </p>
                ) : null}
              </div>

              {detail.referral.share_patient_details ? (
                <PatientSummarySection history={historyForSections} />
              ) : null}

              {detail.prescription ? (
                <section className="space-y-3">
                  <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <Pill className="h-5 w-5 text-teal-600" />
                    Referred Prescription
                  </h3>
                  <div className="space-y-3 rounded-2xl border border-teal-200 bg-white p-4 shadow-sm">
                    <div className="grid gap-3 text-sm sm:grid-cols-3">
                      {detail.prescription.symptoms ? (
                        <div>
                          <p className="text-xs font-semibold text-slate-500">Symptoms</p>
                          <p>{detail.prescription.symptoms}</p>
                        </div>
                      ) : null}
                      {detail.prescription.diagnosis ? (
                        <div>
                          <p className="text-xs font-semibold text-slate-500">Diagnosis</p>
                          <p>{detail.prescription.diagnosis}</p>
                        </div>
                      ) : null}
                      {detail.prescription.advice ? (
                        <div>
                          <p className="text-xs font-semibold text-slate-500">Advice</p>
                          <p>{detail.prescription.advice}</p>
                        </div>
                      ) : null}
                    </div>
                    {detail.prescription.items?.length ? (
                      <div className="divide-y rounded-xl border border-slate-200">
                        {detail.prescription.items.map((med) => (
                          <div
                            key={med.id}
                            className="grid gap-2 px-3 py-2 text-xs text-slate-700 sm:grid-cols-[1.4fr_0.8fr_0.8fr_0.8fr]"
                          >
                            <p className="font-semibold text-slate-900">
                              {med.medicine_name}
                              {med.instruction ? (
                                <span className="block font-normal text-slate-500">{med.instruction}</span>
                              ) : null}
                            </p>
                            <p>{med.dosage || "-"}</p>
                            <p>{med.frequency || "-"}</p>
                            <p>{med.duration || "-"}</p>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </section>
              ) : null}

              {detail.referral.share_medical_history ? (
                <>
                  <VisitHistorySection history={historyForSections} />
                  <LabReportsSection
                    fallbackPatientCode={detail.referral.patient_code || "-"}
                    fallbackPatientName={detail.referral.patient_name}
                    history={historyForSections}
                    previewReportId={previewReportId}
                    setPreviewReportId={setPreviewReportId}
                  />
                </>
              ) : (
                <div className="rounded-xl border border-dashed bg-white p-6 text-center text-sm text-muted-foreground">
                  Full medical history was not shared with this referral.
                </div>
              )}

              {detail.referral.share_medical_history || detail.referral.share_prescriptions ? (
                <PatientDocumentsCard
                  patientId={detail.referral.patient_id}
                  patientName={detail.referral.patient_name}
                  documents={detail.uploadedDocuments || []}
                  readOnly
                  title="Shared Uploaded Documents & Paper Prescriptions"
                />
              ) : null}
            </div>
          )}

          <div className="flex shrink-0 items-center justify-end gap-2 border-t bg-white px-5 py-3">
            <Button permissionIgnore variant="outline" onClick={() => window.print()}>
              <Printer className="mr-1.5 h-4 w-4" />
              Print
            </Button>
            {!isPatient &&
            detail?.referral &&
            direction === "incoming" &&
            (detail.referral.status === "pending" || detail.referral.status === "accepted") ? (
              <Button
                permissionIgnore
                className="bg-teal-600 text-white hover:bg-teal-700"
                onClick={() => void openBookDialog(detail.referral)}
              >
                <CalendarCheck className="mr-1.5 h-4 w-4" />
                Accept & Book
              </Button>
            ) : null}
            <Button permissionIgnore variant="secondary" onClick={() => setDetailOpen(false)}>
              <X className="mr-1.5 h-4 w-4" />
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Decline Dialog */}
      <Dialog open={Boolean(declineTarget)} onOpenChange={(open) => !open && setDeclineTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Decline Referral</DialogTitle>
            <DialogDescription>
              {declineTarget?.referral_code} — {declineTarget?.patient_name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Reason (optional)</Label>
            <Textarea
              rows={3}
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="Explain why this referral cannot be accepted..."
            />
          </div>
          <DialogFooter>
            <Button permissionIgnore variant="outline" onClick={() => setDeclineTarget(null)}>
              Cancel
            </Button>
            <Button
              permissionIgnore
              variant="destructive"
              disabled={statusSubmitting}
              onClick={() =>
                declineTarget && void handleStatusUpdate(declineTarget, "declined", declineReason)
              }
            >
              {statusSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Confirm Decline
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Accept & Book Appointment Dialog */}
      <Dialog open={Boolean(bookTarget)} onOpenChange={(open) => !open && setBookTarget(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Accept & Book Appointment</DialogTitle>
            <DialogDescription>
              {bookTarget?.patient_name} · {bookTarget?.to_clinic_name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Assign Doctor *</Label>
              <Select value={bookDoctorId} onValueChange={setBookDoctorId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select doctor" />
                </SelectTrigger>
                <SelectContent>
                  {targetDoctors.map((doc) => (
                    <SelectItem key={doc.id} value={String(doc.id)}>
                      Dr. {doc.full_name}
                      {doc.specialization ? ` (${doc.specialization})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Appointment Date *</Label>
              <Input
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                value={bookDate}
                onChange={(e) => setBookDate(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Select Free Slot *</Label>
              <Select
                value={bookTime || undefined}
                onValueChange={setBookTime}
                disabled={!bookDoctorId || !bookDate || loadingBookSlots || bookSlots.length === 0}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      !bookDoctorId
                        ? "Select a doctor first"
                        : !bookDate
                          ? "Select a date first"
                          : loadingBookSlots
                            ? "Loading available slots..."
                            : bookSlots.length === 0
                              ? "No slots available"
                              : "Choose a free time slot"
                    }
                  />
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  {bookSlots.map((slot) => (
                    <SelectItem key={slot.time} value={slot.time} disabled={!slot.available}>
                      <span className="flex items-center gap-2">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            slot.available ? "bg-emerald-500" : "bg-slate-300"
                          }`}
                        />
                        <span className={!slot.available ? "text-slate-400 line-through" : ""}>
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
          <DialogFooter>
            <Button permissionIgnore variant="outline" onClick={() => setBookTarget(null)}>
              Cancel
            </Button>
            <Button
              permissionIgnore
              disabled={bookingSubmitting || !bookDoctorId || !bookDate || !bookTime}
              onClick={() => void confirmBooking()}
              className="bg-teal-600 text-white hover:bg-teal-700"
            >
              {bookingSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Confirm Booking
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ReferPatientDialog
        open={selfShareOpen}
        onOpenChange={setSelfShareOpen}
        patient={
          isPatient && patientUserId
            ? { id: patientUserId, name: patientUserName }
            : null
        }
        onSuccess={() => void loadReferrals()}
      />
    </DashboardLayout>
  );
}
