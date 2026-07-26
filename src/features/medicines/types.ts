export interface Medicine {
  id: number;
  clinic_id: number;
  name: string;
  generic_name: string;
  category: string;
  manufacturer: string;
  stock_quantity: number;
  unit_price: number;
  expiry_date: string;
  batch_number: string;
  reorder_level: number;
  form?: string;
  gst_percent?: number;
  hsn_code?: string;
  days_to_expiry?: number;
  is_low_stock?: number;
  status?: "In Stock" | "Low Stock" | "Out of Stock";
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface PaginatedData {
  total: number;
  page: number;
  limit: number;
  data: Medicine[];
}

export interface MedicineFormData {
  name: string;
  generic_name: string;
  manufacturer: string;
  category: string;
  unit_price: string;
  stock_quantity: string;
  reorder_level: string;
  expiry_date: string;
  batch_number: string;
  form: string;
  gst_percent: string;
}

export interface MedicineFormErrors {
  name?: string;
  manufacturer?: string;
  category?: string;
  batch_number?: string;
  expiry_date?: string;
  unit_price?: string;
  stock_quantity?: string;
  reorder_level?: string;
}

export interface ClinicOption {
  id: string;
  name: string;
}

export interface MedicinesLoadingState {
  medicines: boolean;
  action: boolean;
  auth: boolean;
}

export interface MedicinePaginationState {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  limit: number;
}

export interface MedicineStockUpdateState {
  quantity: string;
  type: "add" | "remove";
}

export interface MedicineInventoryStats {
  totalValue: number;
  inStockCount: number;
  lowStockCount: number;
}

export interface MedicineImportPreviewRow {
  action: "insert" | "update" | "skip";
  isValid: boolean;
  issue?: string;
  rowNumber: number;
  values: Record<string, string>;
}

export interface MedicineImportPreview {
  headers: string[];
  invalidRows: number;
  insertRows: number;
  missingColumns: string[];
  rows: MedicineImportPreviewRow[];
  sheetName: string;
  totalRows: number;
  updateRows: number;
  validRows: number;
}

export interface MedicinePayload {
  clinic_id?: number;
  name: string;
  generic_name: string;
  manufacturer: string;
  category: string;
  form: string;
  unit_price: number;
  stock_quantity: number;
  reorder_level: number;
  expiry_date: string;
  batch_number: string;
  gst_percent: number;
}

export interface FetchMedicinesResult {
  items: Medicine[];
  pagination: MedicinePaginationState;
}

export type MedicineVisibleColumns = {
  id: boolean;
  medicine: boolean;
  generic: boolean;
  manufacturer: boolean;
  category: boolean;
  form: boolean;
  unit_price: boolean;
  stock_qty: boolean;
  reorder_level: boolean;
  batch: boolean;
  expiry: boolean;
  gst: boolean;
  status: boolean;
  actions: boolean;
};

export type MedicineStatusKey = NonNullable<Medicine["status"]>;
