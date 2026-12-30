import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  CalendarDays,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FlaskConical,
  Loader2,
  Pill,
  Plus,
  ScanLine,
  Stethoscope,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { useObjectPermission } from "@/features/permissions/useObjectPermission";
import {
  DOCUMENT_CATEGORY_LABELS,
  formatFileSize,
  patientDocumentService,
  resolveDocumentFileUrl,
  type PatientDocumentCategory,
  type PatientDocumentItem,
} from "@/services/api/patient/patientDocumentService";
import { UploadPatientDocumentDialog } from "./UploadPatientDocumentDialog";

interface PatientDocumentsCardProps {
  patientId: number | string;
  patientName?: string;
  appointmentId?: number | string | null;
  defaultClinicName?: string;
  defaultDoctorName?: string;
  defaultDate?: string;
  defaultCategory?: PatientDocumentCategory;
  refreshKey?: number;
  documents?: PatientDocumentItem[];
  readOnly?: boolean;
  onChanged?: () => void;
  title?: string;
  compact?: boolean;
}

const getCategoryMeta = (cat: PatientDocumentCategory) => {
  switch (cat) {
    case "prescription":
      return { icon: Pill, cls: "bg-teal-50 text-teal-700 border-teal-200" };
    case "lab_report":
      return { icon: FlaskConical, cls: "bg-violet-50 text-violet-700 border-violet-200" };
    case "imaging":
      return { icon: ScanLine, cls: "bg-amber-50 text-amber-700 border-amber-200" };
    case "discharge_summary":
      return { icon: Stethoscope, cls: "bg-rose-50 text-rose-700 border-rose-200" };
    case "medical_history":
      return { icon: FileText, cls: "bg-blue-50 text-blue-700 border-blue-200" };
    default:
      return { icon: FileText, cls: "bg-slate-100 text-slate-700 border-slate-200" };
  }
};

export function PatientDocumentsCard({
  patientId,
  patientName,
  appointmentId,
  defaultClinicName,
  defaultDoctorName,
  defaultDate,
  defaultCategory,
  refreshKey = 0,
  documents: controlledDocs,
  readOnly = false,
  onChanged,
  title = "Medical Documents & External Records",
  compact = false,
}: PatientDocumentsCardProps) {
  const { role } = useAuth();
  const isPatient = String(role || "").trim().toLowerCase().replace(/[\s-]+/g, "_") === "patient";
  const docAccess = useObjectPermission("patient_documents");
  const canUploadDoc = !readOnly && (isPatient || docAccess.canAdd);
  const canDeleteDoc = !readOnly && (isPatient || docAccess.canDelete);

  const [internalDocs, setInternalDocs] = useState<PatientDocumentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<PatientDocumentItem | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const docs = controlledDocs ?? internalDocs;

  const fetchDocs = useCallback(async () => {
    if (!patientId || controlledDocs !== undefined) return;
    try {
      setLoading(true);
      const list = await patientDocumentService.list(
        patientId,
        appointmentId ? { appointmentId } : undefined,
      );
      setInternalDocs(list);
    } catch {
      setInternalDocs([]);
    } finally {
      setLoading(false);
    }
  }, [appointmentId, controlledDocs, patientId, refreshKey]);

  useEffect(() => {
    void fetchDocs();
  }, [fetchDocs]);

  const filtered = useMemo(
    () =>
      docs.filter((d) => {
        if (categoryFilter !== "all" && d.category !== categoryFilter) return false;
        return true;
      }),
    [categoryFilter, docs],
  );

  const handleDelete = async (doc: PatientDocumentItem) => {
    try {
      setDeletingId(doc.id);
      await patientDocumentService.remove(patientId, doc.id);
      toast.success("Document removed.");
      if (controlledDocs === undefined) {
        setInternalDocs((prev) => prev.filter((item) => item.id !== doc.id));
      }
      onChanged?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove document");
    } finally {
      setDeletingId(null);
    }
  };

  const isPdf = (doc: PatientDocumentItem) =>
    String(doc.mime_type || "").toLowerCase().includes("pdf") ||
    String(doc.file_url || "").toLowerCase().endsWith(".pdf");

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
            <FileText className="h-[18px] w-[18px]" />
          </div>
          <div>
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              {title}
              <Badge variant="secondary" className="text-[11px]">
                {filtered.length}
              </Badge>
            </h3>
            {!compact ? (
              <p className="text-xs text-slate-500">
                Offline paper prescriptions linked to visits &amp; external clinic/lab records
              </p>
            ) : null}
          </div>
        </div>

        {canUploadDoc ? (
          <Button
            type="button"
            permissionIgnore
            size="sm"
            onClick={() => setUploadOpen(true)}
            className="gap-1.5 rounded-xl bg-teal-600 text-white hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" />
            Upload Record
          </Button>
        ) : null}
      </div>

      {/* Filters */}
      {docs.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "all", label: "All" },
            { id: "prescription", label: "Prescriptions" },
            { id: "lab_report", label: "Lab Reports" },
            { id: "medical_history", label: "History" },
            { id: "imaging", label: "Imaging" },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCategoryFilter(item.id)}
              className={`rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                categoryFilter === item.id
                  ? "border-teal-600 bg-teal-600 text-white"
                  : "border-slate-200 bg-white text-slate-600 hover:border-teal-300"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border bg-white py-10 text-sm text-muted-foreground">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-teal-600" />
          Loading documents...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-4 py-8 text-center">
          <FileText className="mx-auto h-7 w-7 text-slate-300" />
          <p className="mt-2 text-sm font-medium text-slate-700">No uploaded documents found</p>
          <p className="mt-0.5 text-xs text-slate-500">
            Upload old prescriptions, lab reports, or offline visit papers in PDF or image format.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((doc) => {
            const meta = getCategoryMeta(doc.category);
            const Icon = meta.icon;
            const fileUrl = resolveDocumentFileUrl(doc.file_url);
            const canDelete = canDeleteDoc && (!isPatient || doc.uploaded_by_type === "patient");

            return (
              <div
                key={doc.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${meta.cls}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-sm font-bold text-slate-900">{doc.title}</p>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" className={`text-[10px] ${meta.cls}`}>
                        {DOCUMENT_CATEGORY_LABELS[doc.category]}
                      </Badge>
                      <Badge
                        variant="outline"
                        className={
                          doc.source_type === "orbodoc_visit"
                            ? "border-sky-200 bg-sky-50 text-[10px] text-sky-700"
                            : "border-amber-200 bg-amber-50 text-[10px] text-amber-800"
                        }
                      >
                        {doc.source_type === "orbodoc_visit" ? "OrboDoc Visit" : "External"}
                      </Badge>
                    </div>

                    <div className="mt-2 space-y-0.5 text-[11px] text-slate-500">
                      {doc.source_clinic_name ? (
                        <p className="flex items-center gap-1 truncate">
                          <Building2 className="h-3 w-3 shrink-0" />
                          {doc.source_clinic_name}
                          {doc.doctor_name ? ` · ${doc.doctor_name}` : ""}
                        </p>
                      ) : doc.doctor_name ? (
                        <p className="truncate">{doc.doctor_name}</p>
                      ) : null}
                      <p className="flex flex-wrap items-center gap-x-2">
                        {doc.document_date ? (
                          <span className="flex items-center gap-1">
                            <CalendarDays className="h-3 w-3" />
                            {doc.document_date}
                          </span>
                        ) : null}
                        {doc.file_size ? <span>{formatFileSize(doc.file_size)}</span> : null}
                        <span>
                          By {doc.uploaded_by_type === "patient" ? "Patient" : doc.uploaded_by_name || "Clinic Staff"}
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-1.5 border-t border-slate-100 pt-2.5">
                  <Button
                    type="button"
                    permissionIgnore
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewDoc(doc)}
                    className="h-8 gap-1 rounded-lg text-xs"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </Button>
                  <Button
                    type="button"
                    permissionIgnore
                    variant="outline"
                    size="sm"
                    asChild
                    className="h-8 gap-1 rounded-lg text-xs"
                  >
                    <a href={fileUrl} download={doc.file_name} target="_blank" rel="noopener noreferrer">
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </a>
                  </Button>
                  {canDelete ? (
                    <Button
                      type="button"
                      permissionIgnore
                      variant="ghost"
                      size="icon"
                      disabled={deletingId === doc.id}
                      onClick={() => void handleDelete(doc)}
                      className="h-8 w-8 text-red-500 hover:bg-red-50 hover:text-red-700"
                      title="Delete document"
                    >
                      {deletingId === doc.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <UploadPatientDocumentDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        patientId={patientId}
        patientName={patientName}
        defaultAppointmentId={appointmentId ?? null}
        defaultCategory={defaultCategory ?? (appointmentId ? "prescription" : "lab_report")}
        defaultClinicName={defaultClinicName}
        defaultDoctorName={defaultDoctorName}
        defaultDate={defaultDate}
        onUploaded={(doc) => {
          if (controlledDocs === undefined) {
            setInternalDocs((prev) => [doc, ...prev]);
          }
          onChanged?.();
        }}
      />

      {/* Preview Dialog */}
      <Dialog open={Boolean(previewDoc)} onOpenChange={(o) => !o && setPreviewDoc(null)}>
        <DialogContent className="flex h-[85dvh] w-[calc(100vw-1.5rem)] max-w-4xl flex-col gap-0 overflow-hidden rounded-2xl p-0 [&>button]:right-4 [&>button]:top-4 [&>button]:text-white [&>button]:opacity-100">
          <DialogHeader className="flex flex-row items-center justify-between bg-slate-950 px-5 py-3.5 pr-12 text-white">
            <DialogTitle className="truncate text-base text-white">
              {previewDoc?.title || "Document Preview"}
            </DialogTitle>
            {previewDoc ? (
              <a
                href={resolveDocumentFileUrl(previewDoc.file_url)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-medium text-white hover:bg-white/20"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open
              </a>
            ) : null}
          </DialogHeader>
          <div className="flex-1 overflow-auto bg-slate-100 p-3">
            {previewDoc ? (
              isPdf(previewDoc) ? (
                <iframe
                  title={previewDoc.title}
                  src={resolveDocumentFileUrl(previewDoc.file_url)}
                  className="h-full min-h-[60dvh] w-full rounded-xl border bg-white"
                />
              ) : (
                <img
                  src={resolveDocumentFileUrl(previewDoc.file_url)}
                  alt={previewDoc.title}
                  className="mx-auto max-h-full rounded-xl object-contain shadow-sm"
                />
              )
            ) : null}
          </div>
          <div className="flex justify-end border-t bg-white px-4 py-2.5">
            <Button
              type="button"
              permissionIgnore
              variant="outline"
              size="sm"
              onClick={() => setPreviewDoc(null)}
            >
              <X className="mr-1.5 h-3.5 w-3.5" />
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
