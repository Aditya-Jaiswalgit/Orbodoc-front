import { useEffect, useRef, useState } from "react";
import { format } from "date-fns";
import { Edit, FlaskConical, Plus } from "lucide-react";

import { API_ROOT } from "@/config/api";
import { LabReportForm } from "@/components/patients/lab-reports/LabReportForm";
import { buildDesignerReportHtml, buildPrintableReportHtml, getStatusColor, guessTestType, normalizeStatus } from "@/components/patients/lab-reports/helpers";
import { LabReportsTable } from "@/components/patients/lab-reports/LabReportsTable";
import type { ExtendedLabReport, PatientForDialog } from "@/components/patients/lab-reports/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { DEFAULT_PAGE_SIZE } from "@/config/pagination";

interface LabReportsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patient: PatientForDialog | null;
}

export function LabReportsDialog({ open, onOpenChange, patient }: LabReportsDialogProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const REPORTS_PER_PAGE = DEFAULT_PAGE_SIZE;
  const [reports, setReports] = useState<ExtendedLabReport[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [savingReport, setSavingReport] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingReport, setViewingReport] = useState<ExtendedLabReport | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [formData, setFormData] = useState({
    testName: "",
    date: new Date(),
    status: "Pending" as "Pending" | "Processing" | "Completed",
    result: "",
    fileName: "",
    fileData: "",
  });
  const [dateInput, setDateInput] = useState(format(new Date(), "dd/MM/yyyy"));

  const fetchLabReports = async () => {
    if (!patient?.id) return;
    setLoadingReports(true);
    try {
      const token = sessionStorage.getItem("token");
      const clinicId = sessionStorage.getItem("activeClinicId") || sessionStorage.getItem("clinic_id") || "";
      const params = new URLSearchParams({ patient_id: String(patient.id), page: "1", limit: "200" });
      if (clinicId) params.set("clinic_id", String(clinicId));
      const response = await fetch(`${API_ROOT}/labs/tests?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result?.message || "Failed to load lab reports");
      const rows = Array.isArray(result?.data?.data) ? result.data.data : Array.isArray(result?.data) ? result.data : [];
      setReports(rows.map((item: any) => ({
        id: String(item.id),
        patientId: String(item.patient_id || patient.id || ""),
        testName: String(item.test_name || ""),
        date: String(item.expected_at || item.created_at || new Date().toISOString()),
        status: normalizeStatus(item.status) as "Pending" | "Processing" | "Completed",
        result: String(item.description || ""),
        fileName: "",
        fileData: "",
      })));
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load lab reports",
        variant: "destructive",
      });
    } finally {
      setLoadingReports(false);
    }
  };

  const resetForm = () => {
    setFormData({ testName: "", date: new Date(), status: "Pending", result: "", fileName: "", fileData: "" });
    setDateInput(format(new Date(), "dd/MM/yyyy"));
    setEditingId(null);
    setShowForm(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [open]);

  useEffect(() => {
    if (!open || !patient?.id) return;
    void fetchLabReports();
  }, [open, patient?.id]);

  const handleEdit = (report: ExtendedLabReport) => {
    setFormData({
      testName: report.testName,
      date: new Date(report.date),
      status: report.status,
      result: report.result,
      fileName: report.fileName || "",
      fileData: report.fileData || "",
    });
    setDateInput(format(new Date(report.date), "dd/MM/yyyy"));
    setEditingId(report.id);
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    setReports((current) => current.filter((report) => report.id !== id));
    toast({ title: "Lab Report Deleted", description: "Record has been removed." });
  };

  const handleSave = async () => {
    if (!formData.testName) {
      toast({ title: "Error", description: "Please select a test.", variant: "destructive" });
      return;
    }
    if (!patient?.id) return;
    setSavingReport(true);
    try {
      const token = sessionStorage.getItem("token");
      const clinicId = sessionStorage.getItem("activeClinicId") || sessionStorage.getItem("clinic_id") || "";
      const payload = {
        patient_id: Number(patient.id),
        test_name: formData.testName,
        test_type: guessTestType(formData.testName),
        description: formData.result || null,
        status: formData.status.toLowerCase(),
        expected_at: format(formData.date, "yyyy-MM-dd"),
        ...(clinicId ? { clinic_id: Number(clinicId) } : {}),
      };
      const request = editingId
        ? fetch(`${API_ROOT}/labs/tests/${editingId}`, {
            method: "PUT",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          })
        : fetch(`${API_ROOT}/labs/tests`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          });
      const response = await request;
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result?.message || "Failed to save lab report");
      toast({ title: editingId ? "Lab Report Updated" : "Lab Report Added" });
      await fetchLabReports();
      resetForm();
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save lab report",
        variant: "destructive",
      });
    } finally {
      setSavingReport(false);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "Error", description: "File size must be less than 5MB.", variant: "destructive" });
      return;
    }
    const reader = new FileReader();
    reader.onload = (loadEvent) => {
      const base64 = loadEvent.target?.result as string;
      setFormData((current) => ({ ...current, fileName: file.name, fileData: base64 }));
      toast({ title: "File Uploaded", description: `${file.name} attached successfully.` });
    };
    reader.readAsDataURL(file);
  };

  const handleDownload = (report: ExtendedLabReport) => {
    if (report.fileData) {
      const link = document.createElement("a");
      link.href = report.fileData;
      link.download = report.fileName || `${report.testName.replace(/\s+/g, "_")}_Report.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast({ title: "Downloaded", description: "Lab report downloaded successfully." });
      return;
    }
    const reportContent = buildDesignerReportHtml(patient, report);
    const blob = new Blob([reportContent], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${report.testName.replace(/\s+/g, "_")}_Report.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast({ title: "Downloaded", description: "Color lab report downloaded successfully." });
  };

  const handlePrint = (report: ExtendedLabReport) => {
    if (!patient) return;
    const printWindow = window.open("", "_blank", "width=900,height=700");
    if (!printWindow) {
      toast({ title: "Error", description: "Please allow popups to print report.", variant: "destructive" });
      return;
    }
    printWindow.document.write(buildPrintableReportHtml(patient, report));
    printWindow.document.close();
  };

  const handleDateInputChange = (value: string) => {
    setDateInput(value);
    const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!match) return;
    const [, day, month, year] = match;
    const parsedDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    if (!isNaN(parsedDate.getTime())) {
      setFormData((current) => ({ ...current, date: parsedDate }));
    }
  };

  if (!patient) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FlaskConical className="h-5 w-5 text-primary" />
            Lab Reports - {patient.firstName}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {!showForm && !viewingReport ? (
            <Button onClick={() => setShowForm(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              Add Lab Report
            </Button>
          ) : null}

          {viewingReport ? (
            <div className="space-y-4 rounded-lg border bg-muted/30 p-4">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">{viewingReport.testName}</h4>
                <Button variant="outline" size="sm" onClick={() => setViewingReport(null)}>Close</Button>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Date:</span>
                  <p className="font-medium">{format(new Date(viewingReport.date), "MMMM dd, yyyy")}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Status:</span>
                  <p><Badge variant={getStatusColor(viewingReport.status)}>{viewingReport.status}</Badge></p>
                </div>
              </div>
              <div>
                <span className="text-sm text-muted-foreground">Result:</span>
                <p className="mt-1 whitespace-pre-wrap rounded border bg-background p-3">
                  {viewingReport.result || "Results pending..."}
                </p>
              </div>
            </div>
          ) : null}

          {showForm ? (
            <LabReportForm
              dateInput={dateInput}
              editingId={editingId}
              fileInputRef={fileInputRef}
              formData={formData}
              onCancel={resetForm}
              onDateInputChange={handleDateInputChange}
              onFileUpload={handleFileUpload}
              onRemoveFile={() => {
                setFormData((current) => ({ ...current, fileData: "", fileName: "" }));
                if (fileInputRef.current) fileInputRef.current.value = "";
                toast({ title: "File Removed" });
              }}
              onSave={() => void handleSave()}
              savingReport={savingReport}
              setFormData={setFormData}
            />
          ) : null}

          <LabReportsTable
            currentPage={currentPage}
            loadingReports={loadingReports}
            onDelete={handleDelete}
            onDownload={handleDownload}
            onEdit={handleEdit}
            onPageChange={setCurrentPage}
            onPrint={handlePrint}
            renderStatusBadge={(status) => <Badge variant={getStatusColor(status)}>{status}</Badge>}
            reports={reports}
            reportsPerPage={REPORTS_PER_PAGE}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
