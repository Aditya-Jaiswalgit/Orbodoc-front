import { format } from "date-fns";

import type { ExtendedLabReport, PatientForDialog } from "@/components/patients/lab-reports/types";

export const normalizeStatus = (value?: string) => {
  const status = String(value || "").trim().toLowerCase();
  if (status === "completed" || status === "complete") return "Completed";
  if (status === "processing" || status === "in_progress") return "Processing";
  return "Pending";
};

export const guessTestType = (testName: string) => {
  const source = testName.toLowerCase();
  if (source.includes("urine")) return "Urine";
  if (source.includes("x-ray") || source.includes("xray")) return "X-Ray";
  if (source.includes("mri")) return "MRI";
  if (source.includes("ct")) return "CT";
  if (source.includes("ultrasound")) return "Ultrasound";
  return "Blood";
};

export const buildDesignerReportHtml = (
  patient: PatientForDialog | null,
  report: ExtendedLabReport,
) => {
  const safeResult = (report.result || "Results pending...").replace(/\n/g, "<br />");
  const reportDate = format(new Date(report.date), "MMMM dd, yyyy");
  const generatedOn = format(new Date(), "dd MMM yyyy, hh:mm a");
  const statusColor =
    report.status === "Completed" ? "#166534" : report.status === "Processing" ? "#1d4ed8" : "#92400e";
  const statusBg =
    report.status === "Completed" ? "#dcfce7" : report.status === "Processing" ? "#dbeafe" : "#fef3c7";

  return `<!doctype html><html><head><meta charset="utf-8" /><title>${report.testName} - Lab Report</title><style>*{box-sizing:border-box}body{margin:0;padding:24px;font-family:Arial,sans-serif;background:#f1f5f9;color:#0f172a}.page{max-width:860px;margin:0 auto;border:1px solid #dbeafe;border-radius:14px;overflow:hidden;background:#fff}.header{padding:20px 24px;background:linear-gradient(135deg,#0ea5e9,#2563eb);color:#fff}.header h1{margin:0;font-size:24px}.header p{margin:6px 0 0;opacity:.95}.meta{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;padding:18px 24px;background:#f8fafc;border-bottom:1px solid #e2e8f0}.meta-item{background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px}.label{font-size:12px;color:#64748b;margin-bottom:4px;text-transform:uppercase}.value{font-size:15px;font-weight:700}.status{display:inline-block;padding:6px 10px;border-radius:999px;font-size:12px;font-weight:700;color:${statusColor};background:${statusBg}}.section{padding:20px 24px}.section h2{margin:0 0 10px;color:#1e3a8a;font-size:17px}.result-box{border:1px solid #bfdbfe;background:#eff6ff;border-radius:10px;padding:14px;line-height:1.6}.footer{margin-top:14px;padding-top:10px;border-top:1px dashed #cbd5e1;color:#64748b;font-size:12px;display:flex;justify-content:space-between;gap:12px}@media (max-width:640px){.meta{grid-template-columns:1fr}}</style></head><body><div class="page"><div class="header"><h1>Diagnostic Lab Report</h1><p>Color report export</p></div><div class="meta"><div class="meta-item"><div class="label">Patient Name</div><div class="value">${patient?.firstName || ""}</div></div><div class="meta-item"><div class="label">Patient ID</div><div class="value">${patient?.id || "-"}</div></div><div class="meta-item"><div class="label">Test Name</div><div class="value">${report.testName}</div></div><div class="meta-item"><div class="label">Report Date</div><div class="value">${reportDate}</div></div><div class="meta-item"><div class="label">Status</div><div class="value"><span class="status">${report.status}</span></div></div><div class="meta-item"><div class="label">Generated On</div><div class="value">${generatedOn}</div></div></div><div class="section"><h2>Result Summary</h2><div class="result-box">${safeResult}</div><div class="footer"><span>Authorized Signature: __________________</span><span>Clinic Management System</span></div></div></div></body></html>`;
};

export const buildPrintableReportHtml = (
  patient: PatientForDialog,
  report: ExtendedLabReport,
) => {
  const safeResult = (report.result || "Results pending...").replace(/\n/g, "<br />");
  const printedOn = format(new Date(), "dd MMM yyyy, hh:mm a");
  const reportDate = format(new Date(report.date), "dd MMM yyyy");
  const statusColor =
    report.status === "Completed" ? "#166534" : report.status === "Processing" ? "#1d4ed8" : "#92400e";
  const statusBg =
    report.status === "Completed" ? "#dcfce7" : report.status === "Processing" ? "#dbeafe" : "#fef3c7";
  return `<!doctype html><html><head><title>Lab Report - ${report.testName}</title><style>*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;background:#f8fafc;color:#0f172a;-webkit-print-color-adjust:exact;print-color-adjust:exact}.page{max-width:820px;margin:24px auto;background:#fff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden}.header{background:linear-gradient(135deg,#0ea5e9,#2563eb);color:#fff;padding:20px 24px}.header h1{margin:0;font-size:24px;letter-spacing:.3px}.header p{margin:6px 0 0;opacity:.95}.meta{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;padding:18px 24px;border-bottom:1px solid #e2e8f0;background:#f8fafc}.meta-item{padding:10px 12px;background:#fff;border:1px solid #e2e8f0;border-radius:8px}.label{font-size:12px;color:#64748b;margin-bottom:4px;text-transform:uppercase;letter-spacing:.4px}.value{font-size:15px;font-weight:700}.status{display:inline-block;padding:6px 10px;border-radius:999px;font-size:12px;font-weight:700;color:${statusColor};background:${statusBg}}.section{padding:20px 24px}.section h2{margin:0 0 10px;font-size:17px;color:#1e3a8a}.result-box{border:1px solid #bfdbfe;background:#eff6ff;border-radius:8px;padding:14px;font-size:14px;line-height:1.55}.footer{border-top:1px dashed #cbd5e1;margin-top:18px;padding-top:12px;font-size:12px;color:#64748b;display:flex;justify-content:space-between;gap:12px}@media print{body{background:#fff}.page{margin:0;border:0;border-radius:0;max-width:100%}}</style></head><body><div class="page"><div class="header"><h1>Diagnostic Lab Report</h1><p>Clear, color-coded and print-ready report</p></div><div class="meta"><div class="meta-item"><div class="label">Patient Name</div><div class="value">${patient.firstName}</div></div><div class="meta-item"><div class="label">Patient ID</div><div class="value">${patient.id}</div></div><div class="meta-item"><div class="label">Test Name</div><div class="value">${report.testName}</div></div><div class="meta-item"><div class="label">Report Date</div><div class="value">${reportDate}</div></div><div class="meta-item"><div class="label">Status</div><div class="value"><span class="status">${report.status}</span></div></div><div class="meta-item"><div class="label">Printed On</div><div class="value">${printedOn}</div></div></div><div class="section"><h2>Result Summary</h2><div class="result-box">${safeResult}</div><div class="footer"><span>Authorized Signature: __________________</span><span>Generated by Clinic Management System</span></div></div></div><script>window.onload=function(){window.print();};</script></body></html>`;
};

export const getStatusColor = (status: string) => {
  switch (status) {
    case "Completed":
      return "default";
    case "Processing":
      return "secondary";
    default:
      return "outline";
  }
};
