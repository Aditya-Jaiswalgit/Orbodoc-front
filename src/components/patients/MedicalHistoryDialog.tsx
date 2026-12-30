import { useEffect, useMemo, useState } from "react";
import { differenceInYears } from "date-fns";
import {
  Activity,
  CalendarClock,
  FileText,
  HeartPulse,
  Printer,
  RotateCcw,
  Search,
  Share2,
  SlidersHorizontal,
  X,
} from "lucide-react";

import { API_ROOT } from "@/config/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DialogLoadingState } from "@/components/loading/BrandedLoaders";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { LabReportsSection, PatientSummarySection, VisitHistorySection } from "@/components/patients/medical-history/sections";
import { PatientDocumentsCard } from "@/components/patients/PatientDocumentsCard";
import { ReferPatientDialog } from "@/components/patients/ReferPatientDialog";
import { useAuth } from "@/contexts/AuthContext";
import { useObjectPermission } from "@/features/permissions/useObjectPermission";
import type { HistoryPayload, PatientForDialog } from "@/components/patients/medical-history/types";
import type { MedicalHistory } from "@/types/patient";

interface MedicalHistoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patient: PatientForDialog | null;
  onSave: (patientId: string, data: MedicalHistory) => void;
}

export function MedicalHistoryDialog({ open, onOpenChange, patient }: MedicalHistoryDialogProps) {
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<HistoryPayload | null>(null);
  const { role } = useAuth();
  const isPatientUser = String(role || "").trim().toLowerCase().replace(/[\s-]+/g, "_") === "patient";
  const referralAccess = useObjectPermission("referrals");
  const documentAccess = useObjectPermission("patient_documents");
  const [referOpen, setReferOpen] = useState(false);
  const [historyTick, setHistoryTick] = useState(0);
  const [previewReportId, setPreviewReportId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [recordFilter, setRecordFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");

  useEffect(() => {
    if (!open || !patient?.id) return;
    const token = sessionStorage.getItem("token");
    if (!token) return;

    const fetchHistory = async () => {
      try {
        setLoading(true);
        setSearchQuery("");
        setRecordFilter("all");
        setDateFilter("all");
        const response = await fetch(`${API_ROOT}/patients/${patient.id}/medical-history`, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });
        const result = await response.json();
        if (!response.ok || !result?.success) {
          throw new Error(result?.message || "Failed to load medical history");
        }
        setHistory(result?.data || null);
        setPreviewReportId(null);
      } catch (error) {
        setHistory(null);
        setPreviewReportId(null);
        toast.error(error instanceof Error ? error.message : "Failed to load medical history");
      } finally {
        setLoading(false);
      }
    };
    void fetchHistory();
  }, [open, patient?.id, historyTick]);

  useEffect(() => {
    setPreviewReportId(null);
  }, [dateFilter, recordFilter, searchQuery]);

  const patientName = `${patient?.firstName || ""}`.trim();
  const age = useMemo(() => {
    const dob = history?.patient?.date_of_birth;
    if (!dob) return "-";
    const parsed = new Date(dob);
    if (isNaN(parsed.getTime())) return "-";
    return `${differenceInYears(new Date(), parsed)} yrs`;
  }, [history?.patient?.date_of_birth]);

  const filteredHistory = useMemo<HistoryPayload | null>(() => {
    if (!history) return null;
    const query = searchQuery.trim().toLowerCase();

    const visits =
      recordFilter === "reports"
        ? []
        : (history.visits || []).filter((visit) => {
            const searchableText = [
              visit.reason,
              visit.notes,
              visit.status,
              visit.doctor_name,
              visit.diagnosis,
              visit.symptoms,
              visit.advice,
              visit.prescription_id,
              ...(visit.medicines || []).flatMap((medicine) => [
                medicine.medicine_name,
                medicine.dosage,
                medicine.frequency,
                medicine.duration,
                medicine.instruction,
              ]),
            ]
              .filter((value) => value !== null && value !== undefined)
              .join(" ")
              .toLowerCase();

            return (
              (!query || searchableText.includes(query)) &&
              isOverallHistoryDateMatch(visit.appointment_date, dateFilter)
            );
          });

    const labReports =
      recordFilter === "visits"
        ? []
        : (history.labReports || []).filter((report) => {
            const searchableText = [
              report.test_name,
              report.test_type,
              report.sample_type,
              report.status,
              report.report_id,
              report.doctor_name,
              report.technician_name,
              report.remarks,
              typeof report.report_data === "string"
                ? report.report_data
                : JSON.stringify(report.report_data || {}),
            ]
              .filter((value) => value !== null && value !== undefined)
              .join(" ")
              .toLowerCase();

            return (
              (!query || searchableText.includes(query)) &&
              isOverallHistoryDateMatch(
                report.uploaded_at || report.created_at,
                dateFilter,
              )
            );
          });

    return { ...history, visits, labReports };
  }, [dateFilter, history, recordFilter, searchQuery]);

  const filtersActive =
    Boolean(searchQuery) || recordFilter !== "all" || dateFilter !== "all";
  const matchingRecordCount =
    (filteredHistory?.visits.length || 0) +
    (filteredHistory?.labReports.length || 0);
  const totalRecordCount =
    (history?.visits.length || 0) + (history?.labReports.length || 0);

  if (!patient) return null;

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-5xl flex-col gap-0 overflow-hidden rounded-2xl border-0 bg-slate-50 p-0 text-slate-900 shadow-2xl sm:h-[min(880px,calc(100dvh-2rem))] sm:w-[calc(100vw-2rem)] sm:rounded-[24px] [&>button]:right-4 [&>button]:top-4 [&>button]:z-20 [&>button]:rounded-full [&>button]:bg-white/10 [&>button]:p-2 [&>button]:text-white [&>button]:opacity-100 [&>button]:ring-1 [&>button]:ring-white/20 hover:[&>button]:bg-white/20">
        <DialogHeader className="relative shrink-0 overflow-hidden bg-slate-950 px-4 py-4 pr-14 text-white sm:px-7 sm:py-5">
          <div className="absolute -right-16 -top-20 h-48 w-48 rounded-full bg-teal-400/15 blur-3xl" />
          <div className="absolute bottom-0 left-1/3 h-20 w-56 rounded-full bg-cyan-400/10 blur-3xl" />
          <DialogTitle className="relative flex w-full items-center justify-between gap-4 leading-normal">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-400 text-slate-950 shadow-lg shadow-teal-950/30 sm:h-12 sm:w-12">
                <HeartPulse className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-lg font-bold leading-6 tracking-tight text-white sm:text-2xl">Medical history</h2>
                <div className="mt-1 flex min-h-5 flex-wrap items-center gap-x-2 gap-y-1 text-xs font-normal leading-5 text-slate-300 sm:text-[13px]">
                  <span className="max-w-[140px] truncate font-semibold text-white sm:max-w-none">{patientName || "-"}</span>
                  <Badge className="rounded-full border border-teal-300/20 bg-teal-300/10 px-2 py-0.5 text-[10px] font-semibold text-teal-200 hover:bg-teal-300/10 sm:px-2.5 sm:text-[11px]">
                    {patient.patientCode || "-"}
                  </Badge>
                  <span>{history?.patient?.gender || "Gender not recorded"} · {age}</span>
                </div>
              </div>
            </div>
            {!loading && history ? (
              <div className="hidden items-center gap-2 md:flex">
                <div className="min-w-[88px] rounded-xl border border-white/10 bg-white/[0.07] px-3 py-1.5">
                  <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-slate-400">
                    <CalendarClock className="h-3 w-3 text-teal-300" /> Visits
                  </p>
                  <p className="text-base font-bold leading-5 text-white">{history.visits?.length || 0}</p>
                </div>
                <div className="min-w-[88px] rounded-xl border border-white/10 bg-white/[0.07] px-3 py-1.5">
                  <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-slate-400">
                    <FileText className="h-3 w-3 text-teal-300" /> Reports
                  </p>
                  <p className="text-base font-bold leading-5 text-white">{history.labReports?.length || 0}</p>
                </div>
              </div>
            ) : null}
          </DialogTitle>
        </DialogHeader>

        {!loading && history ? (
          <div className="shrink-0 border-b border-slate-200 bg-white px-3 py-3 sm:px-7">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="hidden h-4 w-4 shrink-0 text-teal-600 sm:block" />
              <div className="grid min-w-0 flex-1 grid-cols-2 gap-2 sm:grid-cols-[minmax(240px,1fr)_170px_170px]">
                <div className="relative col-span-2 sm:col-span-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search visits, diagnosis, medicines, lab tests..."
                    aria-label="Search medical history"
                    className="h-10 rounded-xl border-slate-200 bg-slate-50/70 pl-9 pr-9 shadow-none"
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                      aria-label="Clear medical history search"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>

                <Select value={recordFilter} onValueChange={setRecordFilter}>
                  <SelectTrigger className="h-10 min-w-0 rounded-xl border-slate-200 bg-slate-50/70 px-2.5 text-xs shadow-none" aria-label="Filter medical history by record type">
                    <SelectValue placeholder="All history" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All history</SelectItem>
                    <SelectItem value="visits">Visits only</SelectItem>
                    <SelectItem value="reports">Lab reports only</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={dateFilter} onValueChange={setDateFilter}>
                  <SelectTrigger className="h-10 min-w-0 rounded-xl border-slate-200 bg-slate-50/70 px-2.5 text-xs shadow-none" aria-label="Filter medical history by date">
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

            {filtersActive ? (
              <div className="mt-2 flex items-center justify-between gap-3 px-0.5">
                <p className="text-xs text-slate-500">
                  {matchingRecordCount} of {totalRecordCount} medical records match
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 rounded-lg px-2 text-xs text-slate-500"
                  onClick={() => {
                    setSearchQuery("");
                    setRecordFilter("all");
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

        {loading ? (
          <DialogLoadingState
            icon={<Activity className="h-7 w-7 text-teal-600" />}
            title="Loading medical history..."
            subtitle="Collecting visits, reports, and patient summary."
          />
        ) : (
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain bg-slate-50 px-3 py-4 [scrollbar-gutter:stable] sm:space-y-7 sm:px-7 sm:py-6">
            <PatientSummarySection history={filteredHistory} />
            {filtersActive && matchingRecordCount === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-12 text-center">
                <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <Search className="h-6 w-6" />
                </span>
                <p className="text-sm font-bold text-slate-800">No matching medical records</p>
                <p className="mt-1 text-xs text-slate-500">Try changing your search, record type, or date filter.</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-4 h-8 rounded-xl text-xs"
                  onClick={() => {
                    setSearchQuery("");
                    setRecordFilter("all");
                    setDateFilter("all");
                  }}
                >
                  <RotateCcw className="mr-1.5 h-3 w-3" />
                  Clear filters
                </Button>
              </div>
            ) : (
              <>
                {recordFilter !== "reports" ? (
                  <VisitHistorySection history={filteredHistory} />
                ) : null}
                {recordFilter !== "visits" ? (
                  <LabReportsSection
                    fallbackPatientCode={patient.patientCode}
                    fallbackPatientName={patientName}
                    history={filteredHistory}
                    previewReportId={previewReportId}
                    setPreviewReportId={setPreviewReportId}
                  />
                ) : null}
                {patient?.id && (isPatientUser || documentAccess.canView || documentAccess.canAdd) ? (
                  <PatientDocumentsCard
                    patientId={patient.id}
                    patientName={patientName}
                    documents={history?.uploadedDocuments || []}
                    onChanged={() => setHistoryTick((t) => t + 1)}
                    title="Uploaded Documents & Paper Prescriptions"
                  />
                ) : null}
              </>
            )}
          </div>
        )}

        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-slate-200 bg-white px-3 py-3 sm:gap-3 sm:px-7">
          <p className="hidden text-xs text-slate-400 sm:block">Private patient information · Handle with care</p>
          <div className="ml-auto flex items-center gap-2">
          <Button variant="outline" className="h-9 rounded-xl border-slate-200 px-3.5 text-slate-600 shadow-none" onClick={() => window.print()}>
            <Printer className="mr-2 h-4 w-4" />
            Print
          </Button>
          {!isPatientUser && referralAccess.canAdd ? (
            <Button
              type="button"
              permissionObject="referrals"
              permissionAction="add"
              variant="outline"
              className="h-9 rounded-xl border-teal-200 bg-teal-50/70 px-3.5 text-teal-700 shadow-none hover:bg-teal-100"
              onClick={() => setReferOpen(true)}
            >
              <Share2 className="mr-2 h-4 w-4" />
              Refer Patient
            </Button>
          ) : null}
          <Button className="h-9 rounded-xl bg-slate-900 px-4 text-white hover:bg-slate-800" onClick={() => onOpenChange(false)}>
            <X className="mr-2 h-4 w-4" />
            Close
          </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
    <ReferPatientDialog
      open={referOpen}
      onOpenChange={setReferOpen}
      patient={
        patient
          ? {
              id: patient.id,
              name: patientName,
              patientCode: patient.patientCode,
            }
          : null
      }
    />
    </>
  );
}

function isOverallHistoryDateMatch(
  dateValue: string | null | undefined,
  filter: string,
) {
  if (filter === "all") return true;
  if (!dateValue) return false;

  const parsedDate = new Date(dateValue);
  if (Number.isNaN(parsedDate.getTime())) return false;

  const today = new Date();
  today.setHours(23, 59, 59, 999);

  if (filter === "this-year") {
    return parsedDate.getFullYear() === today.getFullYear();
  }

  const earliestDate = new Date(today);
  earliestDate.setDate(
    earliestDate.getDate() - (filter === "30-days" ? 30 : 90),
  );
  earliestDate.setHours(0, 0, 0, 0);
  return parsedDate >= earliestDate && parsedDate <= today;
}
