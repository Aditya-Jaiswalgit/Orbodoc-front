import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { API_ROOT } from "@/config/api";
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardPlus,
  FileText,
  IndianRupee,
  Lightbulb,
  NotebookPen,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Stethoscope,
  UserRound,
  X,
} from "lucide-react";
import { DialogLoadingState } from "@/components/loading/BrandedLoaders";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  DEFAULT_PAGE_SIZE,
  PAGINATION_VISIBILITY_THRESHOLD,
} from "@/config/pagination";

interface PatientForDialog {
  id: string;
  firstName: string;
  patientCode: string;
}

interface ConsultationItem {
  appointment_id: string | number;
  appointment_date?: string | null;
  appointment_time?: string | null;
  status?: string | null;
  reason?: string | null;
  notes?: string | null;
  doctor_name?: string | null;
  specialization?: string | null;
  consultation_fee?: string | number | null;
  prescription_id?: string | number | null;
  diagnosis?: string | null;
  symptoms?: string | null;
  advice?: string | null;
  consultation_created_at?: string | null;
}

interface ConsultationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patient: PatientForDialog | null;
}

const CONSULTATIONS_PER_PAGE = DEFAULT_PAGE_SIZE;

export function ConsultationDialog({
  open,
  onOpenChange,
  patient,
}: ConsultationDialogProps) {
  const [loading, setLoading] = useState(false);
  const [consultations, setConsultations] = useState<ConsultationItem[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");

  const filteredConsultations = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return consultations.filter((consultation) => {
      const searchableText = [
        consultation.doctor_name,
        consultation.specialization,
        consultation.reason,
        consultation.status,
        consultation.diagnosis,
        consultation.symptoms,
        consultation.advice,
        consultation.notes,
        consultation.prescription_id,
        consultation.appointment_date,
      ]
        .filter(hasData)
        .join(" ")
        .toLowerCase();

      return (
        (!query || searchableText.includes(query)) &&
        (statusFilter === "all" ||
          getStatusGroup(consultation.status) === statusFilter) &&
        isWithinDateFilter(consultation.appointment_date, dateFilter)
      );
    });
  }, [consultations, dateFilter, searchQuery, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredConsultations.length / CONSULTATIONS_PER_PAGE),
  );
  const paginatedConsultations = useMemo(() => {
    const start = (currentPage - 1) * CONSULTATIONS_PER_PAGE;
    return filteredConsultations.slice(start, start + CONSULTATIONS_PER_PAGE);
  }, [filteredConsultations, currentPage]);

  useEffect(() => {
    if (!open) return;
    setCurrentPage(1);
    setSearchQuery("");
    setStatusFilter("all");
    setDateFilter("all");
  }, [open, patient?.id]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, dateFilter]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  useEffect(() => {
    if (!open || !patient?.id) return;
    const token = sessionStorage.getItem("token");
    if (!token) return;

    const fetchConsultations = async () => {
      try {
        setLoading(true);
        const response = await fetch(
          `${API_ROOT}/patients/${patient.id}/consultations`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
        );
        const result = await response.json();
        if (!response.ok || !result?.success) {
          throw new Error(result?.message || "Failed to load consultations");
        }
        const rows = Array.isArray(result?.data?.consultations)
          ? result.data.consultations
          : [];
        setConsultations(rows);
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Failed to load consultations",
        );
        setConsultations([]);
      } finally {
        setLoading(false);
      }
    };

    void fetchConsultations();
  }, [open, patient?.id]);

  if (!patient) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-4xl flex-col gap-0 overflow-hidden rounded-2xl border-primary/10 bg-background/95 p-0 shadow-2xl backdrop-blur-xl sm:h-[min(760px,calc(100dvh-2rem))] sm:w-[calc(100vw-2rem)] sm:rounded-[24px]">
        <DialogHeader className="shrink-0 border-b border-primary/10 bg-gradient-to-br from-primary/15 via-primary/[0.06] to-transparent px-4 py-4 text-left sm:px-6 sm:py-5">
          <DialogTitle className="flex items-center gap-3 pr-8">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20">
              <Stethoscope className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xl font-bold tracking-tight sm:text-2xl">
                Consultation History
              </span>
              <span className="mt-0.5 block truncate text-sm font-normal text-muted-foreground">
                {patient.firstName}{hasData(patient.patientCode) ? ` • ${patient.patientCode}` : ""}
              </span>
            </span>
          </DialogTitle>
          <DialogDescription className="sr-only">
            Consultation history for {patient.firstName}.
          </DialogDescription>
        </DialogHeader>

        {!loading && consultations.length > 0 ? (
          <div className="shrink-0 border-b border-border/60 bg-background/95 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="hidden h-4 w-4 shrink-0 text-primary sm:block" />
              <div className="grid min-w-0 flex-1 grid-cols-2 gap-2 sm:grid-cols-[minmax(220px,1fr)_170px_170px]">
                <div className="relative col-span-2 sm:col-span-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search doctor, reason, diagnosis..."
                    aria-label="Search consultations"
                    className="h-10 rounded-xl bg-muted/25 pl-9 pr-9 shadow-none"
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                      aria-label="Clear search"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>

                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="h-10 rounded-xl bg-muted/25 shadow-none" aria-label="Filter by status">
                    <SelectValue placeholder="All Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="complete">Completed</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={dateFilter} onValueChange={setDateFilter}>
                  <SelectTrigger className="h-10 rounded-xl bg-muted/25 shadow-none" aria-label="Filter by date">
                    <SelectValue placeholder="All dates" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All dates</SelectItem>
                    <SelectItem value="30-days">Last 30 days</SelectItem>
                    <SelectItem value="90-days">Last 90 days</SelectItem>
                    <SelectItem value="this-year">This year</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {searchQuery || statusFilter !== "all" || dateFilter !== "all" ? (
              <div className="mt-2 flex items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">
                  {filteredConsultations.length} of {consultations.length} consultations match
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 rounded-lg px-2 text-xs text-muted-foreground"
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("all");
                    setDateFilter("all");
                  }}
                >
                  <RotateCcw className="mr-1.5 h-3 w-3" />
                  Reset filters
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 [scrollbar-gutter:stable] [scrollbar-width:thin] sm:p-6">
          {loading ? (
            <DialogLoadingState
              icon={<Stethoscope className="h-7 w-7 text-primary" />}
              title="Loading consultations..."
              subtitle="Fetching visit and consultation history."
            />
          ) : consultations.length === 0 ? (
            <div className="animate-in fade-in zoom-in-95 py-14 text-center duration-500">
              <span className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Stethoscope className="h-7 w-7" />
              </span>
              <p className="text-lg font-bold">No consultations yet</p>
              <p className="mt-1 text-sm text-muted-foreground">Consultation history will appear here.</p>
            </div>
          ) : filteredConsultations.length === 0 ? (
            <div className="animate-in fade-in zoom-in-95 py-14 text-center duration-300">
              <span className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <Search className="h-7 w-7" />
              </span>
              <p className="text-lg font-bold">No matching consultations</p>
              <p className="mt-1 text-sm text-muted-foreground">Try changing your search or filters.</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-4 rounded-xl"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("all");
                  setDateFilter("all");
                }}
              >
                <RotateCcw className="mr-2 h-3.5 w-3.5" />
                Clear filters
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {paginatedConsultations.map((item, index) => {
                const appointmentDateTime = formatAppointmentDateTime(item.appointment_date, item.appointment_time);
                const fee = formatFee(item.consultation_fee);
                const detailItems = [
                  { label: "Date & Time", value: appointmentDateTime, icon: <CalendarDays className="h-4 w-4" /> },
                  { label: "Consultation Fee", value: fee, icon: <IndianRupee className="h-4 w-4" />, accent: true },
                  { label: "Reason", value: item.reason, icon: <FileText className="h-4 w-4" /> },
                  { label: "Prescription ID", value: item.prescription_id, icon: <ClipboardPlus className="h-4 w-4" /> },
                ].filter((detail) => hasData(detail.value));
                const clinicalNotes = [
                  { label: "Symptoms", value: item.symptoms, icon: <Activity className="h-4 w-4" /> },
                  { label: "Diagnosis", value: item.diagnosis, icon: <Stethoscope className="h-4 w-4" /> },
                  { label: "Advice", value: item.advice, icon: <Lightbulb className="h-4 w-4" /> },
                  { label: "Notes", value: item.notes, icon: <NotebookPen className="h-4 w-4" /> },
                ].filter((note) => hasData(note.value));

                return (
                  <article
                    key={`${String(item.appointment_id)}-${index}`}
                    className="group animate-in fade-in slide-in-from-bottom-3 overflow-hidden rounded-2xl border border-border/60 bg-card/80 shadow-sm duration-500 hover:-translate-y-0.5 hover:border-primary/20 hover:shadow-lg"
                    style={{ animationDelay: `${index * 70}ms`, animationFillMode: "both" }}
                  >
                    <div className="flex flex-col gap-3 border-b border-border/50 bg-gradient-to-r from-primary/[0.08] to-transparent p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-background text-primary shadow-sm ring-1 ring-primary/10 transition-transform duration-300 group-hover:scale-105">
                          <UserRound className="h-5 w-5" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-bold">{item.doctor_name || "Doctor"}</p>
                          {hasData(item.specialization) ? (
                            <p className="truncate text-sm text-muted-foreground">{item.specialization}</p>
                          ) : null}
                        </div>
                      </div>
                      {hasData(item.status) ? <StatusBadge status={item.status as string} /> : null}
                    </div>

                    <div className="space-y-4 p-4">
                      {detailItems.length > 0 ? (
                        <div className="grid gap-2 min-[520px]:grid-cols-2">
                          {detailItems.map((detail) => (
                            <DetailItem key={detail.label} {...detail} />
                          ))}
                        </div>
                      ) : null}

                      {clinicalNotes.length > 0 ? (
                        <div className="grid gap-2 border-t border-border/50 pt-4 min-[520px]:grid-cols-2">
                          {clinicalNotes.map((note) => (
                            <ClinicalNote key={note.label} {...note} />
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-col gap-2 border-t bg-background/95 p-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4">
          {filteredConsultations.length > PAGINATION_VISIBILITY_THRESHOLD ? (
            <div className="flex flex-col gap-2 min-[420px]:flex-row min-[420px]:items-center">
              <p className="text-xs font-medium text-muted-foreground sm:mr-2">
                Showing {(currentPage - 1) * CONSULTATIONS_PER_PAGE + 1} of {filteredConsultations.length}
              </p>
              <div className="flex items-center gap-1 rounded-xl border bg-muted/30 p-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 rounded-lg px-2"
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  disabled={currentPage === 1}
                  aria-label="Previous consultation"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span className="hidden sm:inline">Previous</span>
                </Button>
                <span className="min-w-20 px-2 text-center text-xs font-semibold text-foreground">
                  Page {currentPage} of {totalPages}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 rounded-lg px-2"
                  onClick={() =>
                    setCurrentPage((page) => Math.min(totalPages, page + 1))
                  }
                  disabled={currentPage === totalPages}
                  aria-label="Next consultation"
                >
                  <span className="hidden sm:inline">Next</span>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ) : (
            <span />
          )}
          <Button className="w-full rounded-xl sm:w-auto sm:min-w-28" onClick={() => onOpenChange(false)}>
            <X className="mr-2 h-4 w-4" />
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function hasData(value: unknown) {
  if (value === null || value === undefined) return false;
  if (typeof value !== "string") return true;
  const normalized = value.trim().toLowerCase();
  return normalized !== "" && normalized !== "-" && normalized !== "null" && normalized !== "undefined";
}

function getStatusGroup(status?: string | null) {
  const normalized = String(status || "").trim().toLowerCase();
  if (["approved", "completed", "complete"].includes(normalized)) return "complete";
  if (["cancelled", "canceled", "rejected"].includes(normalized)) return "cancelled";
  return "pending";
}

function isWithinDateFilter(dateValue: string | null | undefined, filter: string) {
  if (filter === "all") return true;
  if (!hasData(dateValue)) return false;

  const parsedDate = new Date(`${String(dateValue).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(parsedDate.getTime())) return false;

  const today = new Date();
  today.setHours(23, 59, 59, 999);

  if (filter === "this-year") {
    return parsedDate.getFullYear() === today.getFullYear();
  }

  const days = filter === "30-days" ? 30 : 90;
  const earliestDate = new Date(today);
  earliestDate.setDate(earliestDate.getDate() - days);
  earliestDate.setHours(0, 0, 0, 0);
  return parsedDate >= earliestDate && parsedDate <= today;
}

function formatAppointmentDateTime(dateValue?: string | null, timeValue?: string | null) {
  if (!hasData(dateValue) && !hasData(timeValue)) return null;
  let dateLabel = "";
  if (hasData(dateValue)) {
    const rawDate = String(dateValue).slice(0, 10);
    const parsedDate = new Date(`${rawDate}T00:00:00`);
    dateLabel = Number.isNaN(parsedDate.getTime())
      ? String(dateValue)
      : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(parsedDate);
  }

  let timeLabel = "";
  if (hasData(timeValue)) {
    const [hourText, minuteText] = String(timeValue).split(":");
    const hour = Number(hourText);
    const minute = Number(minuteText || 0);
    if (Number.isFinite(hour) && Number.isFinite(minute)) {
      timeLabel = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true }).format(
        new Date(2000, 0, 1, hour, minute),
      );
    } else {
      timeLabel = String(timeValue);
    }
  }
  return [dateLabel, timeLabel].filter(Boolean).join(" • ");
}

function formatFee(value?: string | number | null) {
  if (!hasData(value)) return null;
  const amount = Number(value);
  return Number.isFinite(amount)
    ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(amount)
    : String(value);
}

function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  return (
    <span
      className={cn(
        "w-fit rounded-full px-3 py-1 text-xs font-bold capitalize shadow-sm",
        ["approved", "completed", "complete"].includes(normalized)
          ? "bg-emerald-100 text-emerald-700"
          : ["cancelled", "canceled", "rejected"].includes(normalized)
            ? "bg-rose-100 text-rose-700"
            : "bg-amber-100 text-amber-700",
      )}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}

function DetailItem({
  label,
  value,
  icon,
  accent,
}: {
  label: string;
  value: unknown;
  icon: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl bg-muted/35 px-3 py-2.5 transition-colors hover:bg-primary/[0.06]">
      <span className="mt-0.5 shrink-0 text-primary/75">{icon}</span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className={cn("mt-0.5 break-words text-sm font-semibold", accent && "text-primary")}>{String(value)}</p>
      </div>
    </div>
  );
}

function ClinicalNote({ label, value, icon }: { label: string; value: unknown; icon: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border/50 bg-background/70 p-3">
      <p className="flex items-center gap-2 text-xs font-bold text-foreground">
        <span className="text-primary">{icon}</span>
        {label}
      </p>
      <p className="mt-1.5 break-words text-sm leading-relaxed text-muted-foreground">{String(value)}</p>
    </div>
  );
}
