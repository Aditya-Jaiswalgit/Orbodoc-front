import { API_ORIGIN, API_ROOT } from "@/config/api";
import { apiRequest } from "@/services/api/client";

export type PatientDocumentCategory =
  | "lab_report"
  | "prescription"
  | "medical_history"
  | "imaging"
  | "discharge_summary"
  | "other";

export type PatientDocumentSourceType = "orbodoc_visit" | "external_clinic";

export interface PatientDocumentItem {
  id: number;
  patient_id: number;
  clinic_id?: number | null;
  appointment_id?: number | null;
  source_type: PatientDocumentSourceType;
  source_clinic_name?: string | null;
  uploaded_by_type: "patient" | "staff";
  uploaded_by_id: number;
  uploaded_by_name?: string | null;
  title: string;
  category: PatientDocumentCategory;
  document_date?: string | null;
  doctor_name?: string | null;
  notes?: string | null;
  file_url: string;
  file_name: string;
  mime_type?: string | null;
  file_size?: number | null;
  appointment_date?: string | null;
  appointment_time?: string | null;
  created_at: string;
}

export interface LinkableAppointmentOption {
  id: number;
  patient_id: number;
  clinic_id: number;
  appointment_date: string;
  appointment_time?: string | null;
  status?: string | null;
  reason?: string | null;
  clinic_name: string;
  doctor_name?: string | null;
}

export const DOCUMENT_CATEGORY_LABELS: Record<PatientDocumentCategory, string> = {
  lab_report: "Lab Report",
  prescription: "Prescription",
  medical_history: "Medical History",
  imaging: "Imaging / Scan",
  discharge_summary: "Discharge Summary",
  other: "Other Document",
};

export const resolveDocumentFileUrl = (fileUrl?: string | null) => {
  const url = String(fileUrl || "").trim();
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_ORIGIN}${url.startsWith("/") ? "" : "/"}${url}`;
};

export const formatFileSize = (bytes?: number | null) => {
  const n = Number(bytes || 0);
  if (!n) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MB`;
};

const getToken = () =>
  sessionStorage.getItem("token") || sessionStorage.getItem("accessToken") || "";

export const patientDocumentService = {
  async list(
    patientId: number | string,
    params?: { category?: string; sourceType?: string; appointmentId?: number | string },
  ): Promise<PatientDocumentItem[]> {
    const query = new URLSearchParams();
    if (params?.category && params.category !== "all") query.set("category", params.category);
    if (params?.sourceType && params.sourceType !== "all") query.set("source_type", params.sourceType);
    if (params?.appointmentId) query.set("appointment_id", String(params.appointmentId));
    const qs = query.toString() ? `?${query.toString()}` : "";
    const data = await apiRequest<{ documents: PatientDocumentItem[] }>(
      `/patients/${encodeURIComponent(String(patientId))}/documents${qs}`,
    );
    return data?.documents || [];
  },

  async listLinkableAppointments(patientId: number | string): Promise<LinkableAppointmentOption[]> {
    const data = await apiRequest<{ appointments: LinkableAppointmentOption[] }>(
      `/patients/${encodeURIComponent(String(patientId))}/document-appointments`,
    );
    return data?.appointments || [];
  },

  async upload(patientId: number | string, formData: FormData): Promise<PatientDocumentItem> {
    const token = getToken();
    const base = API_ROOT.replace(/\/$/, "");
    const response = await fetch(
      `${base}/patients/${encodeURIComponent(String(patientId))}/documents`,
      {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
        credentials: "include",
      },
    );
    const json = await response.json().catch(() => null);
    if (!response.ok || !json?.success) {
      throw new Error(json?.message || `Upload failed (${response.status})`);
    }
    return json.data.document;
  },

  async remove(patientId: number | string, docId: number | string): Promise<void> {
    await apiRequest(
      `/patients/${encodeURIComponent(String(patientId))}/documents/${encodeURIComponent(String(docId))}`,
      { method: "DELETE" },
    );
  },
};
