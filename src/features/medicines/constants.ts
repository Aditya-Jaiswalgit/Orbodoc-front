import type {
  MedicineFormData,
  MedicinePaginationState,
  MedicineStockUpdateState,
  MedicineStatusKey,
  MedicineVisibleColumns,
} from "@/features/medicines/types";
import { DEFAULT_PAGE_SIZE } from "@/config/pagination";

export const defaultFormData: MedicineFormData = {
  name: "",
  generic_name: "",
  manufacturer: "",
  category: "",
  unit_price: "",
  stock_quantity: "",
  reorder_level: "",
  expiry_date: "",
  batch_number: "",
  form: "",
  gst_percent: "",
};

export const defaultPagination: MedicinePaginationState = {
  currentPage: 1,
  totalPages: 1,
  totalItems: 0,
  limit: DEFAULT_PAGE_SIZE,
};

export const defaultStockUpdate: MedicineStockUpdateState = {
  quantity: "",
  type: "add",
};

export const defaultVisibleColumns: MedicineVisibleColumns = {
  id: false,
  medicine: true,
  generic: false,
  manufacturer: false,
  category: true,
  form: false,
  unit_price: true,
  stock_qty: true,
  reorder_level: false,
  batch: false,
  expiry: true,
  gst: false,
  status: true,
  actions: true,
};

export const medicineStatusStyles: Record<MedicineStatusKey, string> = {
  "In Stock":
    "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  "Low Stock":
    "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  "Out of Stock":
    "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400",
};

export const medicineColumnOptions: Array<{
  key: keyof MedicineVisibleColumns;
  label: string;
}> = [
  { key: "id", label: "ID" },
  { key: "medicine", label: "Medicine" },
  { key: "generic", label: "Generic" },
  { key: "manufacturer", label: "Manufacturer" },
  { key: "category", label: "Category" },
  { key: "form", label: "Form" },
  { key: "unit_price", label: "Unit Price" },
  { key: "stock_qty", label: "Stock Qty" },
  { key: "reorder_level", label: "Reorder Level" },
  { key: "batch", label: "Batch" },
  { key: "expiry", label: "Expiry" },
  { key: "gst", label: "GST %" },
  { key: "status", label: "Status" },
  { key: "actions", label: "Actions" },
];

export const medicineImportColumns = [
  "name",
  "generic_name",
  "manufacturer",
  "category",
  "unit_price",
  "stock_quantity",
  "reorder_level",
  "expiry_date",
  "batch_number",
] as const;

export const MAX_EXCEL_FILE_SIZE_MB = 5;
export const MAX_EXCEL_FILE_SIZE_BYTES = MAX_EXCEL_FILE_SIZE_MB * 1024 * 1024;
export const ALLOWED_EXCEL_TYPES = new Set([
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
]);
