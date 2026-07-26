import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import {
  CalendarDays,
  Download,
  ExternalLink,
  FileText,
  Inbox,
  IndianRupee,
  Microscope,
  Printer,
  Stethoscope,
  UserRound,
} from "lucide-react";

import type { HistoryPayload, LabReportItem } from "@/components/patients/medical-history/types";

export interface ReportRow {
  parameter: string;
  value: string;
  unit: string;
  reference_range: string;
}

export function formatDateTime(date?: string | null, time?: string | null) {
  if (!date) return "-";
  const parsed = new Date(date);
  const dateText = isNaN(parsed.getTime()) ? date : parsed.toLocaleDateString();
  return [dateText, time].filter(Boolean).join(" ");
}

export function Empty({ text, compact = false }: { text: string; compact?: boolean }) {
  return (
    <div
      className={`flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 text-sm text-slate-500 ${
        compact ? "mt-3 p-3" : "p-8"
      }`}
    >
      <Inbox className="h-4 w-4 text-slate-400" />
      <span>{text}</span>
    </div>
  );
}

export function SectionTitle({
  title,
  description,
  icon,
  count,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  count?: number;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        {icon ? (
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-inset ring-teal-100">
            {icon}
          </div>
        ) : null}
        <div className="min-w-0">
          <h3 className="text-sm font-bold tracking-tight text-slate-900 sm:text-base">{title}</h3>
          {description ? <p className="mt-0.5 text-xs text-slate-500">{description}</p> : null}
        </div>
      </div>
      {typeof count === "number" ? (
        <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
          {count}
        </span>
      ) : null}
    </div>
  );
}

export function DetailBlock({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-3">
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">{title}</p>
      <p className="mt-1 text-sm font-medium leading-5 text-slate-800">{value}</p>
    </div>
  );
}

export function InfoRow({ title, value, icon }: { title: string; value: string; icon?: ReactNode }) {
  return (
    <div className="group flex min-h-[76px] items-start gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-colors hover:border-teal-200">
      {icon ? (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition-colors group-hover:bg-teal-50 group-hover:text-teal-700">
          {icon}
        </div>
      ) : null}
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{title}</p>
        <p className="mt-1 break-words text-sm font-semibold text-slate-800">{value}</p>
      </div>
    </div>
  );
}

export function MobileReportField({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] uppercase text-muted-foreground">{label}</p>
      <p className="break-words font-medium text-slate-900">{value}</p>
    </div>
  );
}

export function getReportRows(reportData: LabReportItem["report_data"]): ReportRow[] {
  if (!reportData) return [];
  let parsed = reportData;
  if (typeof reportData === "string") {
    try {
      parsed = JSON.parse(reportData);
    } catch {
      return [{ parameter: "Report Data", value: reportData, unit: "", reference_range: "" }];
    }
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return [];
  const rowPayload = parsed as { rows?: Array<Record<string, unknown>> };
  if (Array.isArray(rowPayload.rows)) {
    return rowPayload.rows.map((row) => ({
      parameter: String(row.parameter ?? ""),
      value: String(row.value ?? ""),
      unit: String(row.unit ?? ""),
      reference_range: String(row.reference_range ?? ""),
    }));
  }
  return Object.entries(parsed).map(([key, value]) => ({
    parameter: key.replace(/_/g, " "),
    value: value == null ? "-" : String(value),
    unit: "",
    reference_range: "",
  }));
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export function buildReportHtml({
  report,
  rows,
  patientName,
  patientId,
  patientCode,
  clinicName,
  uploadedAt,
  statusText,
  price,
}: {
  report: LabReportItem;
  rows: ReportRow[];
  patientName: string;
  patientId: string | number;
  patientCode: string;
  clinicName: string;
  uploadedAt: string;
  statusText: string;
  price: number;
}) {
  const tableRows = (rows.length ? rows : [{ parameter: "-", value: "-", unit: "-", reference_range: "-" }])
    .map((row, index) => `
      <tr>
        <td>${escapeHtml(report.test_name || "-")}</td>
        <td>${escapeHtml(String(report.report_id || "-"))}</td>
        <td>${escapeHtml(row.parameter || "-")}</td>
        <td>${escapeHtml(row.value || "-")}</td>
        <td>${escapeHtml(row.unit || "-")}</td>
        <td>${escapeHtml(row.reference_range || report.reference_range || "-")}</td>
        <td>${escapeHtml(statusText)}</td>
        <td>${escapeHtml(uploadedAt)}</td>
        <td class="right">${index === 0 ? `Rs ${price.toFixed(2)}` : ""}</td>
      </tr>`)
    .join("");

  return `<!doctype html><html><head><meta charset="utf-8" /><title>${escapeHtml(clinicName)} - Lab Report #${escapeHtml(String(report.report_id || report.lab_test_id))}</title><style>body{font-family:Arial,sans-serif;margin:18px;color:#0f172a;background:#f8fafc}.page{border:1px solid #0d9488;background:#fff}.header{border-bottom:1px solid #0d9488;padding:18px;text-align:center}.header h1{margin:0;font-size:28px;text-transform:capitalize}.subtitle{margin:6px 0 0;color:#0f766e;font-size:16px;font-weight:700}.generated{margin:6px 0 0;font-size:13px}.info{display:grid;grid-template-columns:1fr 1fr;border-bottom:1px solid #0d9488}.info-card{padding:14px;border-right:1px solid #e2e8f0}.info-card:last-child{border-right:none}.info-card p{margin:6px 0;font-size:14px}.table-wrap{padding:14px 20px}table{width:100%;border-collapse:collapse}th{border:1px solid #0d9488;padding:8px 6px;text-align:left;font-size:12px;color:#64748b}td{border:1px solid #cbd5e1;padding:8px 6px;font-size:13px;vertical-align:top}.right{text-align:right}.total td{font-weight:700}.remarks{margin:12px 20px 16px;border:1px solid #0d9488;padding:12px}.remarks h3{margin:0 0 8px;color:#0f766e;font-size:16px}.remarks p{margin:0;font-size:15px}.foot{display:flex;justify-content:space-between;border-top:1px solid #0d9488;padding:12px 20px;color:#0f766e;font-size:12px}@media print{body{margin:0;background:#fff}.page{border:none}}</style></head><body><div class="page"><div class="header"><h1>${escapeHtml(clinicName)}</h1><p class="subtitle">Lab Diagnostic Report</p><p class="generated">Generated on: ${escapeHtml(uploadedAt)}</p></div><div class="info"><div class="info-card"><p><b>Patient Name:</b> ${escapeHtml(patientName)}</p><p><b>Patient ID:</b> ${escapeHtml(String(patientId))}</p><p><b>Patient Code:</b> ${escapeHtml(patientCode)}</p></div><div class="info-card"><p><b>Referred Doctor(s):</b> ${escapeHtml(report.doctor_name || "-")}</p><p><b>Technician:</b> ${escapeHtml(report.technician_name || "-")}</p><p><b>Total Price:</b> Rs ${price.toFixed(2)}</p></div></div><div class="table-wrap"><table><thead><tr><th>Test Name</th><th>Report ID</th><th>Parameter</th><th>Value</th><th>Unit</th><th>Reference Range</th><th>Status</th><th>Uploaded At</th><th class="right">Price</th></tr></thead><tbody>${tableRows}<tr class="total"><td colspan="8" class="right">Total</td><td class="right">Rs ${price.toFixed(2)}</td></tr></tbody></table></div><div class="remarks"><h3>Remarks</h3><p>${escapeHtml(report.remarks || "-")}</p></div><div class="foot"><span>Clinic: ${escapeHtml(clinicName)}</span><span>Patient: ${escapeHtml(patientName)} (${escapeHtml(String(patientId))})</span></div></div></body></html>`;
}

export function ReportPreview({
  report,
  patient,
  fallbackPatientName,
  fallbackPatientCode,
}: {
  report: LabReportItem;
  patient?: HistoryPayload["patient"];
  fallbackPatientName: string;
  fallbackPatientCode: string;
}) {
  const rows = getReportRows(report.report_data);
  const patientName = patient?.full_name || fallbackPatientName || "-";
  const patientCode = patient?.patient_code || fallbackPatientCode || "-";
  const patientId = patient?.id || patientCode;
  const clinicName = patient?.clinic_name || "Clinic";
  const uploadedAt = formatDateTime(report.uploaded_at || report.created_at);
  const statusText = report.is_abnormal ? "Abnormal" : "Normal";
  const price = Number(report.price || 0);
  const reportHtml = buildReportHtml({
    clinicName,
    patientCode,
    patientId,
    patientName,
    price,
    report,
    rows,
    statusText,
    uploadedAt,
  });

  const handlePrint = () => {
    const printWindow = window.open("", "_blank", "width=1000,height=800");
    if (!printWindow) return;
    printWindow.document.open();
    printWindow.document.write(reportHtml);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  const handleDownload = () => {
    const blob = new Blob([reportHtml], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `lab-report-${report.report_id || report.lab_test_id}.html`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-slate-100 bg-gradient-to-r from-teal-50 via-white to-white p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-teal-600 shadow-sm ring-1 ring-teal-100">
            <FileText className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-sm font-bold text-slate-900 sm:text-base">{report.test_name || "Lab report"}</h3>
              <Badge
                variant={report.is_abnormal ? "destructive" : "outline"}
                className={report.is_abnormal ? "text-[10px]" : "border-emerald-200 bg-emerald-50 text-[10px] text-emerald-700"}
              >
                {statusText}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {clinicName} · Report #{report.report_id || report.lab_test_id}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <button
            type="button"
            className="flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700"
            onClick={handlePrint}
          >
            <Printer className="h-3.5 w-3.5" />
            Print
          </button>
          <button
            type="button"
            className="flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700"
            onClick={handleDownload}
          >
            <Download className="h-3.5 w-3.5" />
            Download
          </button>
          {report.report_file_url ? (
            <a
              href={report.report_file_url}
              target="_blank"
              rel="noreferrer"
              className="col-span-2 flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 transition-colors hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open file
            </a>
          ) : null}
        </div>
      </div>

      <div className="grid gap-2 border-b border-slate-100 p-4 min-[520px]:grid-cols-2 lg:grid-cols-4 sm:p-5">
        <ReportMeta icon={<UserRound className="h-4 w-4" />} label="Patient" value={`${patientName} · ${patientCode}`} />
        <ReportMeta icon={<Stethoscope className="h-4 w-4" />} label="Referred by" value={report.doctor_name || "Not recorded"} />
        <ReportMeta icon={<Microscope className="h-4 w-4" />} label="Technician" value={report.technician_name || "Not recorded"} />
        <ReportMeta icon={<CalendarDays className="h-4 w-4" />} label="Reported on" value={uploadedAt} />
      </div>

      <div className="p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-slate-900">Test results</h4>
            <p className="mt-0.5 text-xs text-slate-500">{rows.length} parameters recorded</p>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs text-slate-600">
            <IndianRupee className="h-3.5 w-3.5 text-teal-600" />
            <span>Total:</span>
            <strong className="text-slate-900">{price.toFixed(2)}</strong>
          </div>
        </div>

        <div className="hidden overflow-hidden rounded-xl border border-slate-200 min-[640px]:block">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[580px] border-collapse text-left text-xs">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {["Parameter", "Result", "Unit", "Reference range", "Status"].map((label) => (
                    <th key={label} className="border-b border-slate-200 px-3 py-3">{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(rows.length ? rows : [{ parameter: "-", value: "-", unit: "-", reference_range: "-" }]).map((row, index) => (
                  <tr key={`${report.report_id || report.lab_test_id}-${index}`} className="transition-colors hover:bg-slate-50/80">
                    <td className="px-3 py-3 font-semibold text-slate-800">{row.parameter || "-"}</td>
                    <td className="px-3 py-3 text-sm font-bold text-slate-900">{row.value || "-"}</td>
                    <td className="px-3 py-3 text-slate-500">{row.unit || "-"}</td>
                    <td className="px-3 py-3 text-slate-500">{row.reference_range || report.reference_range || "-"}</td>
                    <td className="px-3 py-3">
                      <span className={`rounded-full px-2 py-1 text-[10px] font-bold ${
                        report.is_abnormal ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"
                      }`}>
                        {statusText}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-2 min-[640px]:hidden">
          {(rows.length ? rows : [{ parameter: "-", value: "-", unit: "-", reference_range: "-" }]).map((row, index) => (
            <div key={`${report.report_id || report.lab_test_id}-mobile-${index}`} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">{row.parameter || "-"}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400">Parameter {index + 1}</p>
                </div>
                <p className="shrink-0 text-base font-bold text-teal-700">
                  {row.value || "-"} <span className="text-xs font-medium text-slate-400">{row.unit || ""}</span>
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <MobileReportField label="Reference range" value={row.reference_range || report.reference_range || "-"} />
                <MobileReportField label="Status" value={statusText} />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-slate-100 bg-slate-50/70 p-4 sm:px-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">Clinical remarks</p>
        <p className="mt-1.5 text-sm leading-5 text-slate-700">{report.remarks || "No remarks recorded."}</p>
      </div>
    </div>
  );
}

function ReportMeta({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex min-w-0 items-start gap-2.5 rounded-xl bg-slate-50 px-3 py-3">
      <span className="mt-0.5 shrink-0 text-teal-600">{icon}</span>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
        <p className="mt-1 break-words text-xs font-semibold leading-4 text-slate-700">{value}</p>
      </div>
    </div>
  );
}
