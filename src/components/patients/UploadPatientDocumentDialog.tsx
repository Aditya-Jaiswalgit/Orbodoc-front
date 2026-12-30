import { useEffect, useState } from "react";
import { Building2, Calendar, FileUp, Loader2, Paperclip, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import {
  DOCUMENT_CATEGORY_LABELS,
  formatFileSize,
  patientDocumentService,
  type LinkableAppointmentOption,
  type PatientDocumentCategory,
  type PatientDocumentItem,
} from "@/services/api/patient/patientDocumentService";

interface UploadPatientDocumentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patientId: number | string | null;
  patientName?: string;
  defaultAppointmentId?: number | string | null;
  defaultCategory?: PatientDocumentCategory;
  defaultClinicName?: string;
  defaultDoctorName?: string;
  defaultDate?: string;
  onUploaded?: (doc: PatientDocumentItem) => void;
}

const formatDoctorName = (name?: string | null) => {
  const cleaned = String(name || "").trim().replace(/^dr\.?\s*/i, "");
  return cleaned ? `Dr. ${cleaned}` : "";
};

const formatApptOption = (a: LinkableAppointmentOption) => {
  const datePart = a.appointment_date
    ? (() => {
        const d = new Date(`${a.appointment_date.slice(0, 10)}T00:00:00`);
        return Number.isNaN(d.getTime())
          ? a.appointment_date
          : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
      })()
    : "";
  return [datePart, a.appointment_time?.slice(0, 5), formatDoctorName(a.doctor_name), a.clinic_name]
    .filter(Boolean)
    .join(" · ");
};

export function UploadPatientDocumentDialog({
  open,
  onOpenChange,
  patientId,
  patientName,
  defaultAppointmentId,
  defaultCategory = "lab_report",
  defaultClinicName = "",
  defaultDoctorName = "",
  defaultDate = "",
  onUploaded,
}: UploadPatientDocumentDialogProps) {
  const [category, setCategory] = useState<PatientDocumentCategory>(defaultCategory);
  const [title, setTitle] = useState("");
  const [appointmentId, setAppointmentId] = useState<string>("external");
  const [sourceClinicName, setSourceClinicName] = useState("");
  const [doctorName, setDoctorName] = useState("");
  const [documentDate, setDocumentDate] = useState("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const [appointments, setAppointments] = useState<LinkableAppointmentOption[]>([]);
  const [loadingAppts, setLoadingAppts] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCategory(defaultCategory);
    setTitle(
      defaultAppointmentId && defaultCategory === "prescription"
        ? "Offline Prescription"
        : "",
    );
    setAppointmentId(defaultAppointmentId ? String(defaultAppointmentId) : "external");
    setSourceClinicName(defaultClinicName || "");
    setDoctorName(defaultDoctorName || "");
    setDocumentDate(defaultDate || "");
    setNotes("");
    setFile(null);

    if (!patientId) return;
    const loadAppts = async () => {
      try {
        setLoadingAppts(true);
        const list = await patientDocumentService.listLinkableAppointments(patientId);
        setAppointments(list);
      } catch {
        setAppointments([]);
      } finally {
        setLoadingAppts(false);
      }
    };
    void loadAppts();
  }, [open, patientId, defaultAppointmentId, defaultCategory, defaultClinicName, defaultDoctorName, defaultDate]);

  const handleAppointmentSelect = (value: string) => {
    setAppointmentId(value);
    if (value === "external") return;
    const found = appointments.find((a) => String(a.id) === value);
    if (found) {
      setSourceClinicName(found.clinic_name || "");
      setDoctorName(formatDoctorName(found.doctor_name));
      setDocumentDate(found.appointment_date || "");
    }
  };

  const handleFileChange = (picked?: File | null) => {
    if (!picked) {
      setFile(null);
      return;
    }
    const maxBytes = 10 * 1024 * 1024;
    if (picked.size > maxBytes) {
      toast.error("File too large. Maximum allowed size is 10 MB.");
      return;
    }
    setFile(picked);
    if (!title.trim()) {
      const cleanName = picked.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
      setTitle(cleanName.slice(0, 120));
    }
  };

  const handleSubmit = async () => {
    if (!patientId) return;
    if (!title.trim()) {
      toast.error("Please enter a document title.");
      return;
    }
    if (!file) {
      toast.error("Please choose a PDF or image file to upload.");
      return;
    }

    const fd = new FormData();
    fd.append("document", file);
    fd.append("title", title.trim());
    fd.append("category", category);
    if (appointmentId !== "external") fd.append("appointment_id", appointmentId);
    if (sourceClinicName.trim()) fd.append("source_clinic_name", sourceClinicName.trim());
    if (doctorName.trim()) fd.append("doctor_name", doctorName.trim());
    if (documentDate) fd.append("document_date", documentDate);
    if (notes.trim()) fd.append("notes", notes.trim());

    try {
      setUploading(true);
      const created = await patientDocumentService.upload(patientId, fd);
      toast.success("Document uploaded successfully!");
      onOpenChange(false);
      onUploaded?.(created);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload document");
    } finally {
      setUploading(false);
    }
  };

  const isLinkedVisit = appointmentId !== "external";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92dvh] w-[calc(100vw-1.25rem)] max-w-xl flex-col gap-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-0 shadow-2xl [&>button]:right-4 [&>button]:top-4 [&>button]:z-20 [&>button]:flex [&>button]:h-8 [&>button]:w-8 [&>button]:items-center [&>button]:justify-center [&>button]:rounded-full [&>button]:bg-white/10 [&>button]:p-0 [&>button]:text-white [&>button]:opacity-100 [&>button]:ring-1 [&>button]:ring-white/20 hover:[&>button]:bg-white/20">
        <DialogHeader className="shrink-0 bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 px-6 py-4 pr-14 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-emerald-500 text-slate-950 shadow-lg">
              <FileUp className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-white">
                Upload Medical Record
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-300">
                {patientName ? `${patientName} · ` : ""}Previous history, lab report, scan, or offline prescription
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Source / Link to Appointment */}
          <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <Label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Calendar className="h-3.5 w-3.5 text-teal-600" />
              Link to Appointment
              <span className="font-normal text-slate-400">(Optional)</span>
            </Label>
            <Select
              value={appointmentId}
              onValueChange={handleAppointmentSelect}
              disabled={loadingAppts}
            >
              <SelectTrigger className="h-10 rounded-xl border-slate-200 bg-slate-50/60 text-xs">
                <SelectValue placeholder={loadingAppts ? "Loading visits..." : "External / Previous record"} />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                <SelectItem value="external">
                  None — External Clinic / Lab / Old Record
                </SelectItem>
                {appointments.map((appt) => (
                  <SelectItem key={appt.id} value={String(appt.id)}>
                    {formatApptOption(appt)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-slate-500">
              {isLinkedVisit
                ? "Linked directly to this OrboDoc visit (great for handwritten paper prescriptions)."
                : "Saved under Previous / External Records (other clinic or outside lab)."}
            </p>
          </div>

          {/* Metadata */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">Category *</Label>
                <Select value={category} onValueChange={(v) => setCategory(v as PatientDocumentCategory)}>
                  <SelectTrigger className="h-10 rounded-xl border-slate-200 bg-slate-50/60 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(DOCUMENT_CATEGORY_LABELS).map(([key, label]) => (
                      <SelectItem key={key} value={key}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">Record Date</Label>
                <Input
                  type="date"
                  value={documentDate}
                  onChange={(e) => setDocumentDate(e.target.value)}
                  className="h-10 rounded-xl border-slate-200 bg-slate-50/60 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Document Title *</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. CBC Blood Report / Handwritten Prescription / MRI Knee"
                className="h-10 rounded-xl border-slate-200 bg-slate-50/60 text-sm"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1 text-xs font-semibold text-slate-700">
                  <Building2 className="h-3.5 w-3.5 text-teal-600" />
                  Clinic / Lab Name
                </Label>
                <Input
                  value={sourceClinicName}
                  onChange={(e) => setSourceClinicName(e.target.value)}
                  placeholder="e.g. Apollo Hospital / Lal PathLabs"
                  className="h-9 rounded-xl border-slate-200 bg-slate-50/60 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">Doctor Name</Label>
                <Input
                  value={doctorName}
                  onChange={(e) => setDoctorName(e.target.value)}
                  placeholder="e.g. Dr. Mehta"
                  className="h-9 rounded-xl border-slate-200 bg-slate-50/60 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">Notes (Optional)</Label>
              <Textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any quick context for the doctor..."
                className="resize-none rounded-xl border-slate-200 bg-slate-50/60 text-xs"
              />
            </div>
          </div>

          {/* File Picker */}
          <div className="rounded-2xl border border-dashed border-teal-300 bg-teal-50/40 p-4">
            {file ? (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-teal-200 bg-white px-3 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Paperclip className="h-4 w-4 shrink-0 text-teal-600" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-900">{file.name}</p>
                    <p className="text-[11px] text-slate-500">{formatFileSize(file.size)}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setFile(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  aria-label="Remove file"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center justify-center py-3 text-center">
                <Upload className="mb-2 h-6 w-6 text-teal-600" />
                <p className="text-xs font-semibold text-slate-800">
                  Click to choose PDF, JPG, PNG, or WEBP
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">Maximum file size: 10 MB</p>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/*"
                  className="hidden"
                  onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
                />
              </label>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-slate-200 bg-white px-5 py-3.5">
          <Button
            type="button"
            permissionIgnore
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={uploading}
            className="h-10 rounded-xl border-slate-200 px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            permissionIgnore
            disabled={uploading || !file || !title.trim()}
            onClick={() => void handleSubmit()}
            className="h-10 gap-2 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 px-5 font-semibold text-white shadow-md shadow-teal-600/20 hover:from-teal-700 hover:to-emerald-700"
          >
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {uploading ? "Uploading..." : "Upload Document"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
