import { API_ROOT } from "@/config/api";
import { apiRequest, getAuthHeaders } from "@/services/api/client";


const API_BASE = API_ROOT.replace(/\/$/, "");

export interface LabTestRecord {
  id: number;
  clinic_id: number;
  patient_id: number;
  doctor_id: number | null;
  appointment_id: number | null;
  test_name: string;
  test_code: string;
  test_type: string;
  description: string | null;
  urgency: string;
  sample_type: string | null;
  status: string;
  sample_collected_at: string | null;
  expected_at: string | null;
  price: number;
  created_at: string;
  updated_at?: string | null;
  report_ready?: number;
  report_uploaded_at?: string | null;
  patient_name?: string;
  doctor_name?: string;
}

export interface LabReportRecord {
  id: number;
  lab_test_id: number;
  lab_technician_id: number | null;
  report_file_url: string | null;
  report_data: unknown;
  remarks: string | null;
  reference_range: string | null;
  is_abnormal: number;
  uploaded_at: string;
  test_name?: string;
  technician_name?: string;
  price?: number;
  patient_id?: number;
  patient_name?: string;
  doctor_id?: number | null;
  doctor_name?: string;
}

export interface LabCatalogRecord {
  id: number;
  clinic_id: number;
  lab_test_id: number;
  test_name: string;
  test_code: string | null;
  description: string | null;
  master_status: number;
  price: number;
  discount_price: number;
  home_collection_available: number;
  is_available: number;
  created_at: string;
  updated_at: string;
}

export interface MasterLabTestRecord {
  id: number;
  test_name: string;
  test_code: string | null;
  description: string | null;
  status: number;
  created_at: string;
  updated_at: string;
  clinic_map_id: number | null;
  clinic_price: number | null;
  clinic_discount_price: number | null;
  clinic_home_collection_available: number | null;
  clinic_is_available: number | null;
  is_mapped_for_clinic: number;
}

export interface LabCatalogPayload {
  clinic_id: number;
  test_name: string;
  test_code?: string | null;
  description?: string | null;
  price: number;
  discount_price?: number;
  home_collection_available?: number;
  is_available?: number;
  status?: number;
}

export interface LabCatalogMappingPayload {
  clinic_id: number;
  lab_test_id: number;
  price: number;
  discount_price?: number;
  home_collection_available?: number;
  is_available?: number;
}

export interface PagedResponse<T> {
  total: number;
  page: number;
  limit: number;
  data: T[];
}

export function fetchLabTests(
  patientId?: string,
  clinicId?: string | number,
  search?: string,
  status?: string,
  options?: { limit?: number; page?: number },
) {
  const params = new URLSearchParams();
  if (patientId) params.set("patient_id", String(patientId));
  if (clinicId) params.set("clinic_id", String(clinicId));
  if (search) params.set("search", String(search));
  if (status) params.set("status", String(status));
  if (options?.limit) params.set("limit", String(options.limit));
  if (options?.page) params.set("page", String(options.page));
  const q = params.toString() ? `?${params.toString()}` : "";
  return apiRequest<PagedResponse<LabTestRecord>>(`/labs/tests${q}`);
}

export function fetchLabTestById(id: number | string) {
  return apiRequest<{ test: LabTestRecord }>(`/labs/tests/${id}`);
}

export function createLabTest(payload: {
  clinic_id: number;
  patient_id: number;
  doctor_id?: number;
  appointment_id?: number;
  test_name: string;
  test_code: string;
  test_type: string;
  urgency?: string;
  price?: number;
}) {
  return apiRequest<{ test: LabTestRecord }>(`/labs/tests`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateLabTest(
  id: number | string,
  payload: { expected_at?: string; price?: number },
) {
  return apiRequest<{ test: LabTestRecord }>(`/labs/tests/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function updateLabTestStatus(
  id: number | string,
  payload: { status: string; sample_collected_at?: string },
) {
  return apiRequest<{ test: LabTestRecord }>(`/labs/tests/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function fetchLabReports(
  clinicId?: string | number,
  options?: { limit?: number; page?: number; patientId?: string | number },
) {
  const params = new URLSearchParams();
  if (clinicId) params.set("clinic_id", String(clinicId));
  if (options?.limit) params.set("limit", String(options.limit));
  if (options?.page) params.set("page", String(options.page));
  if (options?.patientId) params.set("patient_id", String(options.patientId));
  const q = params.toString() ? `?${params.toString()}` : "";
  return apiRequest<PagedResponse<LabReportRecord>>(`/labs/reports${q}`);
}

export function fetchLabCatalog(
  clinicId?: string | number,
  options?: {
    limit?: number;
    page?: number;
    search?: string;
    isAvailable?: string | number;
    status?: string | number;
    forceRefresh?: boolean;
  },
) {
  const params = new URLSearchParams();
  if (clinicId) params.set("clinic_id", String(clinicId));
  if (options?.limit) params.set("limit", String(options.limit));
  if (options?.page) params.set("page", String(options.page));
  if (options?.search) params.set("search", String(options.search));
  if (options?.isAvailable !== undefined) {
    params.set("is_available", String(options.isAvailable));
  }
  if (options?.status !== undefined) {
    params.set("status", String(options.status));
  }
  if (options?.forceRefresh) {
    params.set("_refresh", String(Date.now()));
  }
  const q = params.toString() ? `?${params.toString()}` : "";
  return apiRequest<PagedResponse<LabCatalogRecord>>(
    `/labs/catalog${q}`,
    options?.forceRefresh
      ? { cache: "no-store" }
      : undefined,
  );
}

export function fetchMasterLabTests(
  clinicId?: string | number,
  options?: {
    limit?: number;
    page?: number;
    search?: string;
    status?: string | number;
    mapped?: "all" | "mapped" | "unmapped";
    forceRefresh?: boolean;
  },
) {
  const params = new URLSearchParams();
  if (clinicId) params.set("clinic_id", String(clinicId));
  if (options?.limit) params.set("limit", String(options.limit));
  if (options?.page) params.set("page", String(options.page));
  if (options?.search) params.set("search", String(options.search));
  if (options?.status !== undefined) params.set("status", String(options.status));
  if (options?.mapped) params.set("mapped", options.mapped);
  if (options?.forceRefresh) params.set("_refresh", String(Date.now()));
  const q = params.toString() ? `?${params.toString()}` : "";
  return apiRequest<PagedResponse<MasterLabTestRecord>>(
    `/labs/master-tests${q}`,
    options?.forceRefresh
      ? { cache: "no-store" }
      : undefined,
  );
}

export function createLabCatalogItem(payload: LabCatalogPayload) {
  return apiRequest<{ item: LabCatalogRecord }>(`/labs/catalog`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function mapMasterLabTestToClinic(payload: LabCatalogMappingPayload) {
  return apiRequest<{ item: LabCatalogRecord; action: "created" | "updated" }>(
    `/labs/catalog/map-master`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export function updateLabCatalogItem(
  id: number | string,
  payload: LabCatalogPayload,
) {
  return apiRequest<{ item: LabCatalogRecord }>(`/labs/catalog/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function uploadLabCatalogExcel(payload: {
  clinicId: number | string;
  file: File;
}) {
  const formData = new FormData();
  formData.append("file", payload.file);
  formData.append("clinic_id", String(payload.clinicId));

  const headers = getAuthHeaders();
  const authHeader =
    headers && typeof headers === "object" && "Authorization" in headers
      ? { Authorization: (headers as Record<string, string>).Authorization }
      : {};

  const response = await fetch(`${API_BASE}/labs/catalog/upload-excel`, {
    method: "POST",
    headers: authHeader,
    credentials: "include",
    body: formData,
  });

  const raw = await response.text();
  const payloadJson = raw ? JSON.parse(raw) : null;
  if (!response.ok || !payloadJson?.success) {
    throw new Error(payloadJson?.message || "Failed to upload Excel file");
  }

  return payloadJson as {
    success: boolean;
    message: string;
    data: {
      totalExcelRows: number;
      inserted: number;
      skipped: number;
      skippedData: Array<{ row: Record<string, unknown>; reason: string }>;
    };
  };
}

export function fetchLabReportById(id: number | string) {
  return apiRequest<{ report: LabReportRecord }>(`/labs/reports/${id}`);
}

export function fetchLabReportByLabTestId(labTestId: number | string) {
  return apiRequest<{ report: LabReportRecord }>(
    `/labs/reports/by-test/${encodeURIComponent(String(labTestId))}`,
  );
}

export function createLabReportJson(payload: {
  lab_test_id: number;
  lab_technician_id?: number;
  report_data?: Record<string, unknown>;
  remarks?: string;
  reference_range?: string;
  is_abnormal?: number;
}) {
  return apiRequest<{ report: LabReportRecord }>(`/labs/reports`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function createLabReportWithFile(payload: {
  lab_test_id: number;
  lab_technician_id?: number;
  report_file: File;
}) {
  const formData = new FormData();
  formData.append("lab_test_id", String(payload.lab_test_id));
  if (payload.lab_technician_id) {
    formData.append("lab_technician_id", String(payload.lab_technician_id));
  }
  formData.append("report_file", payload.report_file);

  const headers = getAuthHeaders();
  const authHeader =
    headers && typeof headers === "object" && "Authorization" in headers
      ? { Authorization: (headers as Record<string, string>).Authorization }
      : {};

  const response = await fetch(`${API_BASE}/labs/reports`, {
    method: "POST",
    headers: authHeader,
    credentials: "include",
    body: formData,
  });

  const raw = await response.text();
  const payloadJson = raw ? JSON.parse(raw) : null;
  if (!response.ok || !payloadJson?.success) {
    throw new Error(payloadJson?.message || "Failed to upload report");
  }
  return payloadJson.data as { report: LabReportRecord };
}

export function updateLabReport(
  id: number | string,
  payload: {
    report_data?: Record<string, unknown>;
    remarks?: string;
    reference_range?: string;
    is_abnormal?: number;
  },
) {
  return apiRequest(`/labs/reports/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

