import { API_ROOT } from "@/config/api";
import { getMedicineStockStatus } from "@/features/medicines/helpers";
import type {
  ApiResponse,
  ClinicOption,
  FetchMedicinesResult,
  Medicine,
  MedicinePaginationState,
  MedicinePayload,
  PaginatedData,
} from "@/features/medicines/types";

const API_BASE = API_ROOT;

type FetchMedicinesParams = {
  clinicId: number;
  limit: number;
  page: number;
  searchQuery: string;
  showLowStock: boolean;
  token: string;
};

const getJsonHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  "Content-Type": "application/json",
});

const parseResponseJson = async <T>(response: Response) =>
  (await response.json().catch(() => ({}))) as T;

const normalizeMedicines = (items: Medicine[]) =>
  items.map((medicine) => ({
    ...medicine,
    status: getMedicineStockStatus(
      medicine.stock_quantity,
      medicine.reorder_level,
    ),
  }));

export const fetchClinicOptions = async (
  token: string,
  roleName: string,
): Promise<ClinicOption[]> => {
  const endpoint =
    roleName === "super_admin"
      ? `${API_BASE}/clinics`
      : `${API_BASE}/clinics/my-clinics`;

  const response = await fetch(endpoint, {
    headers: getJsonHeaders(token),
  });
  const result = await parseResponseJson<{
    clinics?: unknown[];
    data?: { rows?: unknown[] } | unknown[];
  }>(response);

  if (!response.ok) return [];

  const rows = Array.isArray(result?.data)
    ? result.data
    : Array.isArray(result?.data?.rows)
      ? result.data.rows
      : Array.isArray(result?.clinics)
        ? result.clinics
        : [];

  return rows
    .map((clinic) => ({
      id: String((clinic as { id?: string | number })?.id ?? "").trim(),
      name: String((clinic as { name?: string })?.name ?? "Clinic"),
    }))
    .filter((clinic) => clinic.id);
};

export const fetchMedicinesPage = async ({
  clinicId,
  limit,
  page,
  searchQuery,
  showLowStock,
  token,
}: FetchMedicinesParams): Promise<FetchMedicinesResult> => {
  let url = `${API_BASE}/medicines`;
  const params = new URLSearchParams({
    clinic_id: String(clinicId),
    page: String(page),
    limit: String(limit),
  });

  if (searchQuery) {
    url = `${API_BASE}/medicines/search`;
    params.set("q", searchQuery);
  } else if (showLowStock) {
    url = `${API_BASE}/medicines/low-stock`;
  }

  const finalUrl = `${url}?${params.toString()}`;
  const response = await fetch(finalUrl, { headers: getJsonHeaders(token) });
  const result = await parseResponseJson<
    ApiResponse<PaginatedData | Medicine[] | { medicines: Medicine[]; count: number }>
  >(
    response,
  );

  if (!response.ok || !result.success) {
    throw new Error(result.message || `API Error: ${response.status}`);
  }

  let items: Medicine[] = [];
  let pagination: MedicinePaginationState = {
    currentPage: page,
    totalPages: 1,
    totalItems: 0,
    limit,
  };

  if (Array.isArray(result.data)) {
    items = result.data;
    pagination = {
      currentPage: page,
      totalPages: 1,
      totalItems: items.length,
      limit: items.length || limit,
    };
  } else if ("medicines" in result.data && Array.isArray(result.data.medicines)) {
    items = result.data.medicines;
    pagination = {
      currentPage: 1,
      totalPages: 1,
      totalItems: Number(result.data.count ?? items.length),
      limit: items.length || limit,
    };
  } else if ("data" in result.data && result.data.data) {
    items = result.data.data;
    pagination = {
      currentPage: result.data.page,
      totalPages: Math.ceil(result.data.total / result.data.limit),
      totalItems: result.data.total,
      limit: result.data.limit,
    };
  }

  return {
    items: normalizeMedicines(items),
    pagination,
  };
};

export const createMedicineRequest = async (
  token: string,
  payload: MedicinePayload,
) => {
  const response = await fetch(`${API_BASE}/medicines`, {
    method: "POST",
    headers: getJsonHeaders(token),
    body: JSON.stringify(payload),
  });
  const result = await parseResponseJson<ApiResponse<Medicine>>(response);
  if (!response.ok || !result.success) {
    throw new Error(result.message || "Failed to add medicine");
  }
  return result;
};

export const updateMedicineRequest = async (
  token: string,
  medicineId: number,
  payload: MedicinePayload,
) => {
  const response = await fetch(`${API_BASE}/medicines/${medicineId}`, {
    method: "PUT",
    headers: getJsonHeaders(token),
    body: JSON.stringify(payload),
  });
  const result = await parseResponseJson<ApiResponse<Medicine>>(response);
  if (!response.ok || !result.success) {
    throw new Error(result.message || "Failed to update medicine");
  }
  return result;
};

export const updateMedicineStockRequest = async (
  token: string,
  medicineId: number,
  quantity: number,
  type: "add" | "remove",
) => {
  const response = await fetch(`${API_BASE}/medicines/${medicineId}/stock`, {
    method: "PATCH",
    headers: getJsonHeaders(token),
    body: JSON.stringify({ quantity, type }),
  });
  const result = await parseResponseJson<ApiResponse<Medicine>>(response);
  if (!response.ok || !result.success) {
    throw new Error(result.message || "Failed to update stock");
  }
  return result;
};

export const deleteMedicineRequest = async (token: string, medicineId: number) => {
  const response = await fetch(`${API_BASE}/medicines/${medicineId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  const result = await parseResponseJson<ApiResponse<null> | null>(response);
  if (!response.ok || (result && !result.success)) {
    throw new Error(result?.message || "Failed to delete medicine");
  }
  return result;
};

export const uploadMedicinesExcelRequest = async (
  token: string,
  clinicId: number,
  file: File,
) => {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("clinic_id", String(clinicId));

  const response = await fetch(`${API_BASE}/medicines/upload-excel`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  const result = await parseResponseJson<ApiResponse<null>>(response);
  if (!response.ok || !result.success) {
    throw new Error(result.message || "Failed to upload Excel file");
  }
  return result;
};

export const fetchExistingMedicineBatches = async (
  token: string,
  clinicId: number,
  batchNumbers: string[],
) => {
  const response = await fetch(`${API_BASE}/medicines/import-preview`, {
    method: "POST",
    headers: getJsonHeaders(token),
    body: JSON.stringify({
      clinic_id: clinicId,
      batch_numbers: batchNumbers,
    }),
  });
  const result = await parseResponseJson<
    ApiResponse<{ existingBatchNumbers?: string[] }>
  >(response);
  if (!response.ok || !result.success) {
    throw new Error(result.message || "Failed to check duplicate medicine batches");
  }
  return Array.isArray(result.data?.existingBatchNumbers)
    ? result.data.existingBatchNumbers
    : [];
};
