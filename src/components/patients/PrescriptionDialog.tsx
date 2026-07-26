import * as React from "react";
import { API_ROOT } from "@/config/api";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Activity,
  CalendarClock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  FileText,
  Lightbulb,
  Pill,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Stethoscope,
  TestTube2,
  UserRound,
  X,
} from "lucide-react";
import { DialogLoadingState } from "@/components/loading/BrandedLoaders";
import { toast } from "sonner";
import {
  DEFAULT_PAGE_SIZE,
  PAGINATION_VISIBILITY_THRESHOLD,
} from "@/config/pagination";

interface PatientForDialog {
  id: string;
  firstName: string;
  patientCode: string;
}

interface PrescriptionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patient: PatientForDialog | null;
}

interface PrescriptionListItem {
  id: string | number;
  appointment_id?: string | number;
  diagnosis?: string | null;
  symptoms?: string | null;
  advice?: string | null;
  status?: string | null;
  created_at?: string | null;
  doctor_name?: string | null;
  medicine_count?: number;
  test_count?: number;
}

interface PrescriptionDetail {
  id: string | number;
  diagnosis?: string | null;
  symptoms?: string | null;
  advice?: string | null;
  follow_up_days?: number | null;
  doctor_name?: string | null;
  created_at?: string | null;
  status?: string | null;
  items?: Array<{
    id?: string | number;
    medicine_name?: string;
    dosage?: string;
    frequency?: string;
    duration?: string;
  }>;
  tests?: Array<{
    id?: string | number;
    test_name?: string;
    test_code?: string | null;
    test_type?: string | null;
    description?: string | null;
    urgency?: string | null;
    status?: string | null;
    sample_type?: string | null;
    expected_at?: string | null;
    price?: number | string | null;
  }>;
}

const PRESCRIPTIONS_PER_PAGE = DEFAULT_PAGE_SIZE;

export function PrescriptionDialog({
  open,
  onOpenChange,
  patient,
}: PrescriptionDialogProps) {
  const { useEffect, useMemo, useState } = React;
  const [loading, setLoading] = useState(false);
  const [prescriptions, setPrescriptions] = useState<PrescriptionListItem[]>(
    [],
  );
  const [selectedPrescriptionId, setSelectedPrescriptionId] = useState<
    string | null
  >(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedPrescription, setSelectedPrescription] =
    useState<PrescriptionDetail | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [mobileView, setMobileView] = useState<"history" | "details">("history");
  const [currentPage, setCurrentPage] = useState(1);

  const statusOptions = useMemo(
    () =>
      Array.from(
        new Set(
          prescriptions.map((prescription) =>
            String(prescription.status || "final").trim().toLowerCase(),
          ),
        ),
      ).sort(),
    [prescriptions],
  );

  const filteredPrescriptions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return prescriptions.filter((prescription) => {
      const searchableText = [
        prescription.id,
        prescription.doctor_name,
        prescription.diagnosis,
        prescription.symptoms,
        prescription.advice,
        prescription.status,
        prescription.created_at,
      ]
        .filter((value) => value !== null && value !== undefined)
        .join(" ")
        .toLowerCase();

      return (
        (!query || searchableText.includes(query)) &&
        (statusFilter === "all" ||
          String(prescription.status || "final").trim().toLowerCase() ===
            statusFilter) &&
        isPrescriptionWithinDateFilter(prescription.created_at, dateFilter)
      );
    });
  }, [dateFilter, prescriptions, searchQuery, statusFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredPrescriptions.length / PRESCRIPTIONS_PER_PAGE),
  );
  const paginatedPrescriptions = useMemo(() => {
    const start = (currentPage - 1) * PRESCRIPTIONS_PER_PAGE;
    return filteredPrescriptions.slice(start, start + PRESCRIPTIONS_PER_PAGE);
  }, [currentPage, filteredPrescriptions]);

  useEffect(() => {
    if (!open || !patient?.id) return;

    const fetchPrescriptions = async () => {
      try {
        setLoading(true);
        setSelectedPrescription(null);
        setSelectedPrescriptionId(null);
        setSearchQuery("");
        setStatusFilter("all");
        setDateFilter("all");
        setMobileView("history");
        setCurrentPage(1);
        const token = sessionStorage.getItem("token");
        if (!token) return;

        const response = await fetch(
          `${API_ROOT}/prescriptions?patient_id=${encodeURIComponent(
            patient.id,
          )}&limit=100`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
        );
        const result = await response.json();
        if (!response.ok || !result?.success) {
          throw new Error(result?.message || "Failed to fetch prescriptions");
        }
        const rows = Array.isArray(result?.data?.data)
          ? result.data.data
          : Array.isArray(result?.data)
            ? result.data
            : [];
        setPrescriptions(rows);
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Failed to fetch prescriptions",
        );
      } finally {
        setLoading(false);
      }
    };

    void fetchPrescriptions();
  }, [open, patient?.id]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, dateFilter]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  useEffect(() => {
    if (
      selectedPrescriptionId &&
      !filteredPrescriptions.some(
        (prescription) => String(prescription.id) === selectedPrescriptionId,
      )
    ) {
      setSelectedPrescriptionId(null);
      setSelectedPrescription(null);
      setMobileView("history");
    }
  }, [filteredPrescriptions, selectedPrescriptionId]);

  const fetchPrescriptionDetail = async (prescriptionId: string) => {
    try {
      setDetailLoading(true);
      setSelectedPrescriptionId(String(prescriptionId));
      setSelectedPrescription(null);
      setMobileView("details");
      const token = sessionStorage.getItem("token");
      if (!token) return;

      const response = await fetch(
        `${API_ROOT}/prescriptions/${prescriptionId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );
      const result = await response.json();
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to fetch prescription");
      }
      setSelectedPrescription(result?.data?.prescription || result?.data || null);
    } catch (error) {
      setMobileView("history");
      toast.error(
        error instanceof Error ? error.message : "Failed to fetch prescription",
      );
    } finally {
      setDetailLoading(false);
    }
  };

  if (!patient) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-5xl flex-col gap-0 overflow-hidden rounded-2xl border-0 bg-slate-50 p-0 shadow-2xl sm:h-[min(820px,calc(100dvh-2rem))] sm:w-[calc(100vw-2rem)] sm:rounded-[24px] [&>button]:right-4 [&>button]:top-4 [&>button]:z-20 [&>button]:rounded-full [&>button]:bg-white/10 [&>button]:p-2 [&>button]:text-white [&>button]:opacity-100 [&>button]:ring-1 [&>button]:ring-white/20 hover:[&>button]:bg-white/20">
        <DialogHeader className="relative shrink-0 overflow-hidden bg-slate-950 px-4 py-4 pr-14 text-left text-white sm:px-7 sm:py-5">
          <div className="absolute -right-12 -top-20 h-48 w-48 rounded-full bg-teal-400/15 blur-3xl" />
          <div className="absolute bottom-0 left-1/3 h-20 w-56 rounded-full bg-cyan-400/10 blur-3xl" />
          <DialogTitle className="relative flex items-center gap-3.5 leading-normal">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-400 text-slate-950 shadow-lg shadow-teal-950/30 sm:h-12 sm:w-12">
              <Pill className="h-6 w-6" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-xl font-bold tracking-tight text-white sm:text-2xl">
                Prescriptions
              </span>
              <span className="mt-0.5 block truncate text-xs font-normal leading-5 text-slate-300 sm:text-sm">
                <span className="font-semibold text-white">{patient.firstName}</span>
                {patient.patientCode ? ` · ${patient.patientCode}` : ""}
              </span>
            </span>
            {!loading && prescriptions.length > 0 ? (
              <span className="ml-auto hidden rounded-xl border border-white/10 bg-white/[0.07] px-3 py-2 text-left sm:block">
                <span className="block text-[10px] font-medium uppercase tracking-wider text-slate-400">Total records</span>
                <span className="block text-lg font-bold leading-5 text-white">{prescriptions.length}</span>
              </span>
            ) : null}
          </DialogTitle>
          <DialogDescription className="sr-only">
            Prescription history, medicine, and lab test details for {patient.firstName}.
          </DialogDescription>
        </DialogHeader>

        <div className="grid shrink-0 grid-cols-2 border-b border-slate-200 bg-white p-1.5 sm:hidden">
          <button
            type="button"
            onClick={() => setMobileView("history")}
            className={`flex h-9 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-colors ${
              mobileView === "history"
                ? "bg-slate-900 text-white shadow-sm"
                : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            }`}
            aria-pressed={mobileView === "history"}
          >
            <ClipboardList className="h-4 w-4" />
            History
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                mobileView === "history"
                  ? "bg-white/15 text-white"
                  : "bg-slate-100 text-slate-500"
              }`}
            >
              {filteredPrescriptions.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileView("details")}
            className={`flex h-9 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-colors ${
              mobileView === "details"
                ? "bg-slate-900 text-white shadow-sm"
                : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            }`}
            aria-pressed={mobileView === "details"}
          >
            <FileText className="h-4 w-4" />
            Details
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col sm:grid sm:grid-cols-[minmax(230px,0.8fr)_minmax(0,1.55fr)] lg:grid-cols-[minmax(290px,0.8fr)_minmax(0,1.55fr)]">
          <aside
            className={`min-h-0 flex-1 flex-col bg-white sm:flex sm:border-r ${
              mobileView === "history" ? "flex" : "hidden"
            }`}
          >
            <div className="shrink-0 border-b border-slate-100 px-4 py-4 sm:px-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Prescription history</h3>
                  <p className="mt-0.5 text-xs text-slate-500">Select a record to view details</p>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                  {filteredPrescriptions.length}
                </span>
              </div>
            </div>
            {!loading && prescriptions.length > 0 ? (
              <div className="shrink-0 space-y-2 border-b border-slate-100 bg-slate-50/70 p-3 sm:p-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search prescriptions..."
                    aria-label="Search prescriptions"
                    className="h-9 rounded-xl border-slate-200 bg-white pl-9 pr-9 text-sm shadow-none"
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                      aria-label="Clear prescription search"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="h-9 min-w-0 rounded-xl border-slate-200 bg-white px-2.5 text-xs shadow-none" aria-label="Filter prescriptions by status">
                      <SelectValue placeholder="All Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      {statusOptions.map((status) => (
                        <SelectItem key={status} value={status}>
                          {formatStatusLabel(status)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={dateFilter} onValueChange={setDateFilter}>
                    <SelectTrigger className="h-9 min-w-0 rounded-xl border-slate-200 bg-white px-2.5 text-xs shadow-none" aria-label="Filter prescriptions by date">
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

                {searchQuery || statusFilter !== "all" || dateFilter !== "all" ? (
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <p className="truncate text-[11px] text-slate-500">
                      {filteredPrescriptions.length} of {prescriptions.length} match
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setStatusFilter("all");
                        setDateFilter("all");
                      }}
                      className="flex shrink-0 items-center gap-1 text-[11px] font-semibold text-teal-700 hover:text-teal-800"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reset
                    </button>
                  </div>
                ) : (
                  <p className="flex items-center gap-1.5 px-0.5 text-[11px] text-slate-400">
                    <SlidersHorizontal className="h-3 w-3" />
                    Filter by status or date
                  </p>
                )}
              </div>
            ) : null}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 [scrollbar-gutter:stable] [scrollbar-width:thin] sm:p-4">
            {loading ? (
              <DialogLoadingState
                icon={<Pill className="h-7 w-7 text-primary" />}
                title="Loading prescriptions..."
                subtitle="Fetching patient prescription history."
              />
            ) : prescriptions.length === 0 ? (
              <div className="py-12 text-center text-slate-500">
                <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
                  <Pill className="h-6 w-6 text-slate-400" />
                </span>
                <p className="text-sm font-semibold text-slate-700">No prescriptions found</p>
                <p className="mt-1 text-xs">New prescriptions will appear here.</p>
              </div>
            ) : filteredPrescriptions.length === 0 ? (
              <div className="py-10 text-center text-slate-500">
                <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
                  <Search className="h-6 w-6 text-slate-400" />
                </span>
                <p className="text-sm font-semibold text-slate-700">No matching prescriptions</p>
                <p className="mt-1 text-xs">Try changing your search or filters.</p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-4 h-8 rounded-xl text-xs"
                  onClick={() => {
                    setSearchQuery("");
                    setStatusFilter("all");
                    setDateFilter("all");
                  }}
                >
                  <RotateCcw className="mr-1.5 h-3 w-3" />
                  Clear filters
                </Button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {paginatedPrescriptions.map((row) => (
                  <button
                    key={String(row.id)}
                    type="button"
                    className={`group relative w-full overflow-hidden rounded-2xl border p-3.5 text-left transition-all ${
                      selectedPrescriptionId === String(row.id)
                        ? "border-teal-300 bg-teal-50 shadow-sm ring-1 ring-teal-100"
                        : "border-slate-200 bg-white hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md"
                    }`}
                    onClick={() => fetchPrescriptionDetail(String(row.id))}
                  >
                    {selectedPrescriptionId === String(row.id) ? (
                      <span className="absolute inset-y-3 left-0 w-1 rounded-r-full bg-teal-500" />
                    ) : null}
                    <div className="flex items-center justify-between gap-2">
                      <p className="flex items-center gap-2 text-sm font-bold text-slate-900">
                        <FileText className="h-4 w-4 text-teal-600" />
                        Rx #{row.id}
                      </p>
                      <Badge className="border-0 bg-emerald-50 text-[10px] font-bold uppercase text-emerald-700 hover:bg-emerald-50">
                        {row.status || "final"}
                      </Badge>
                    </div>
                    <p className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {formatPrescriptionDate(row.created_at)}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <p className="min-w-0 flex-1 truncate text-xs font-medium text-slate-700">
                        {row.diagnosis || row.symptoms || "No diagnosis"}
                      </p>
                      <ChevronRight className={`h-4 w-4 shrink-0 transition-transform ${
                        selectedPrescriptionId === String(row.id)
                          ? "translate-x-0.5 text-teal-600"
                          : "text-slate-300 group-hover:translate-x-0.5 group-hover:text-teal-500"
                      }`} />
                    </div>
                    {Number(row.medicine_count || 0) > 0 ||
                    Number(row.test_count || 0) > 0 ? (
                      <div className="mt-2.5 flex items-center gap-3 border-t border-slate-200/70 pt-2.5 text-[10px] font-semibold text-slate-500">
                        <span className="flex items-center gap-1">
                          <Pill className="h-3 w-3 text-teal-600" />
                          {Number(row.medicine_count || 0)} medicines
                        </span>
                        <span className="flex items-center gap-1">
                          <TestTube2 className="h-3 w-3 text-sky-600" />
                          {Number(row.test_count || 0)} tests
                        </span>
                      </div>
                    ) : null}
                  </button>
                ))}
              </div>
            )}
            </div>
            {!loading &&
            filteredPrescriptions.length > PAGINATION_VISIBILITY_THRESHOLD ? (
              <div className="shrink-0 border-t border-slate-100 bg-white px-3 py-2.5 sm:px-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="whitespace-nowrap text-[11px] font-medium text-slate-500">
                    {(currentPage - 1) * PRESCRIPTIONS_PER_PAGE + 1}–
                    {Math.min(
                      currentPage * PRESCRIPTIONS_PER_PAGE,
                      filteredPrescriptions.length,
                    )}{" "}
                    of {filteredPrescriptions.length}
                  </p>
                  <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentPage((page) => Math.max(1, page - 1))
                      }
                      disabled={currentPage === 1}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-white hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35"
                      aria-label="Previous prescription page"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[54px] text-center text-[11px] font-semibold text-slate-700">
                      {currentPage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentPage((page) =>
                          Math.min(totalPages, page + 1),
                        )
                      }
                      disabled={currentPage === totalPages}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-white hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35"
                      aria-label="Next prescription page"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </aside>

          <section
            className={`min-h-0 flex-1 overflow-y-auto overscroll-contain bg-slate-50 p-3 [scrollbar-gutter:stable] [scrollbar-width:thin] sm:block sm:p-5 lg:p-6 ${
              mobileView === "details" ? "block" : "hidden"
            }`}
          >
            {detailLoading ? (
              <DialogLoadingState
                icon={<FileText className="h-7 w-7 text-primary" />}
                title="Loading prescription details..."
                subtitle="Preparing selected prescription."
              />
            ) : !selectedPrescription ? (
              <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white/60 px-6 py-12 text-center">
                <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
                  <ClipboardList className="h-7 w-7" />
                </span>
                <p className="font-bold text-slate-800">Select a prescription</p>
                <p className="mt-1 max-w-xs text-sm text-slate-500">
                  Choose a record to view its clinical notes, medicines, and lab tests.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex flex-col gap-4 border-b border-slate-100 bg-teal-50/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-teal-600 shadow-sm ring-1 ring-teal-100">
                        <UserRound className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Prescribed by</p>
                        <p className="truncate text-sm font-bold text-slate-900 sm:text-base">
                          {selectedPrescription.doctor_name || "Doctor not recorded"}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                          <Clock3 className="h-3 w-3" />
                          {formatPrescriptionDate(selectedPrescription.created_at)}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-bold uppercase text-slate-600">
                        Rx #{selectedPrescription.id}
                      </span>
                      <span className="rounded-lg border border-emerald-100 bg-emerald-50 px-2.5 py-1.5 text-[10px] font-bold uppercase text-emerald-700">
                        {selectedPrescription.status || "final"}
                      </span>
                      <div className="flex items-center gap-2 rounded-lg border border-teal-100 bg-white px-2.5 py-1.5 text-xs text-slate-600">
                        <CalendarClock className="h-4 w-4 text-teal-600" />
                        <span>
                          Follow-up: <strong className="text-slate-900">
                            {selectedPrescription.follow_up_days != null
                              ? `${selectedPrescription.follow_up_days} days`
                              : "Not specified"}
                          </strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-3 p-4 lg:grid-cols-2 lg:p-5">
                    <ClinicalDetail
                      icon={<Stethoscope className="h-4 w-4" />}
                      label="Diagnosis"
                      value={selectedPrescription.diagnosis}
                    />
                    <ClinicalDetail
                      icon={<Activity className="h-4 w-4" />}
                      label="Symptoms"
                      value={selectedPrescription.symptoms}
                    />
                    <div className="lg:col-span-2">
                      <ClinicalDetail
                        icon={<Lightbulb className="h-4 w-4" />}
                        label="Clinical advice"
                        value={selectedPrescription.advice}
                      />
                    </div>
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex items-center gap-2.5 border-b border-slate-100 px-4 py-3.5 sm:px-5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
                      <Pill className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Prescribed medicines</h3>
                      <p className="text-[11px] text-slate-500">Dosage, frequency and duration</p>
                    </div>
                    <span className="ml-auto rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                      {selectedPrescription.items?.length || 0}
                    </span>
                  </div>
                  {selectedPrescription.items &&
                  selectedPrescription.items.length > 0 ? (
                    <div className="divide-y divide-slate-100">
                      {selectedPrescription.items.map((item, index) => (
                        <div
                          key={String(item.id || item.medicine_name)}
                          className="flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50 sm:px-5"
                        >
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-500">
                            {index + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-slate-900">{item.medicine_name || "-"}</p>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              <DetailMeta label="Dosage" value={item.dosage} />
                              <DetailMeta label="Frequency" value={item.frequency} />
                              <DetailMeta label="Duration" value={item.duration} />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="px-5 py-10 text-center text-sm text-slate-500">No medicines recorded.</div>
                  )}
                </div>

                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex items-center gap-2.5 border-b border-slate-100 px-4 py-3.5 sm:px-5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                      <TestTube2 className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Prescribed lab tests</h3>
                      <p className="text-[11px] text-slate-500">Test details, priority and sample</p>
                    </div>
                    <span className="ml-auto rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700">
                      {selectedPrescription.tests?.length || 0}
                    </span>
                  </div>
                  {selectedPrescription.tests &&
                  selectedPrescription.tests.length > 0 ? (
                    <div className="divide-y divide-slate-100">
                      {selectedPrescription.tests.map((test, index) => (
                        <div
                          key={String(test.id || `${test.test_name}-${index}`)}
                          className="flex items-start gap-3 px-4 py-4 transition-colors hover:bg-sky-50/40 sm:px-5"
                        >
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-xs font-bold text-sky-700">
                            {index + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-slate-900">
                                  {test.test_name || "Unnamed test"}
                                </p>
                                {test.test_code ? (
                                  <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                                    Code: {test.test_code}
                                  </p>
                                ) : null}
                              </div>
                              <TestStatus status={test.status} />
                            </div>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              <DetailMeta label="Type" value={test.test_type} />
                              <DetailMeta
                                label="Priority"
                                value={formatStatusLabel(test.urgency || "routine")}
                                emphasis={isUrgentTest(test.urgency)}
                              />
                              <DetailMeta label="Sample" value={test.sample_type} />
                              {test.expected_at ? (
                                <DetailMeta
                                  label="Expected"
                                  value={formatCompactDate(test.expected_at)}
                                />
                              ) : null}
                            </div>
                            {test.description ? (
                              <p className="mt-2 rounded-lg bg-slate-50 px-2.5 py-2 text-xs leading-5 text-slate-600">
                                {test.description}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="px-5 py-10 text-center">
                      <span className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-slate-50 text-slate-400">
                        <TestTube2 className="h-4 w-4" />
                      </span>
                      <p className="text-sm font-medium text-slate-600">No lab tests prescribed.</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3 sm:px-7">
          <p className="hidden text-xs text-slate-400 sm:block">Private patient information · Handle with care</p>
          <Button className="ml-auto h-9 rounded-xl bg-slate-900 px-4 text-white hover:bg-slate-800" onClick={() => onOpenChange(false)}>
            <X className="mr-2 h-4 w-4" />
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function formatPrescriptionDate(value?: string | null) {
  if (!value) return "Date not recorded";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

function formatStatusLabel(value: string) {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function isPrescriptionWithinDateFilter(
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
  earliestDate.setDate(earliestDate.getDate() - (filter === "30-days" ? 30 : 90));
  earliestDate.setHours(0, 0, 0, 0);
  return parsedDate >= earliestDate && parsedDate <= today;
}

function ClinicalDetail({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value?: string | null;
}) {
  return (
    <div className="h-full rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
      <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
        <span className="text-teal-600">{icon}</span>
        {label}
      </p>
      <p className="mt-2 text-sm font-medium leading-5 text-slate-800">
        {value || "Not recorded"}
      </p>
    </div>
  );
}

function DetailMeta({
  label,
  value,
  emphasis = false,
}: {
  label: string;
  value?: string | null;
  emphasis?: boolean;
}) {
  return (
    <span
      className={`rounded-lg border px-2 py-1 text-[11px] ${
        emphasis
          ? "border-amber-200 bg-amber-50 text-amber-800"
          : "border-slate-200 bg-slate-50 text-slate-600"
      }`}
    >
      <span className={emphasis ? "text-amber-600" : "text-slate-400"}>{label}:</span>{" "}
      <span className={`font-semibold ${emphasis ? "text-amber-800" : "text-slate-700"}`}>
        {value || "-"}
      </span>
    </span>
  );
}

function TestStatus({ status }: { status?: string | null }) {
  const normalizedStatus = String(status || "ordered").trim().toLowerCase();
  const completed = normalizedStatus === "completed";

  return (
    <span
      className={`shrink-0 rounded-full px-2 py-1 text-[9px] font-bold uppercase ${
        completed
          ? "bg-emerald-50 text-emerald-700"
          : "bg-sky-50 text-sky-700"
      }`}
    >
      {formatStatusLabel(normalizedStatus)}
    </span>
  );
}

function isUrgentTest(value?: string | null) {
  return ["urgent", "stat", "high"].includes(
    String(value || "").trim().toLowerCase(),
  );
}

function formatCompactDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}


