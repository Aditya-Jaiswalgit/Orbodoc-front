import { format } from "date-fns";
import type {
  Medicine,
  MedicineFormData,
  MedicineInventoryStats,
  MedicinePayload,
} from "@/features/medicines/types";

export const getMedicineStockStatus = (
  quantity: number,
  reorderLevel: number,
): Medicine["status"] => {
  if (quantity <= 0) return "Out of Stock";
  if (quantity <= reorderLevel) return "Low Stock";
  return "In Stock";
};

export const getMedicineCategories = (medicines: Medicine[]) =>
  Array.from(
    new Set(
      medicines.map((medicine) => String(medicine.category || "").trim()),
    ),
  ).filter(Boolean);

export const filterMedicines = (
  medicines: Medicine[],
  selectedCategory: string,
  selectedStatus: string,
) =>
  medicines.filter((medicine) => {
    const normalizedSelectedCategory = selectedCategory.trim().toLowerCase();
    const normalizedCategory = String(medicine.category || "")
      .trim()
      .toLowerCase();

    const matchesCategory =
      normalizedSelectedCategory === "all" ||
      normalizedCategory === normalizedSelectedCategory;
    const matchesStatus =
      selectedStatus === "all" || medicine.status === selectedStatus;

    return matchesCategory && matchesStatus;
  });

export const getMedicineStats = (
  medicines: Medicine[],
): MedicineInventoryStats => ({
  totalValue: medicines.reduce(
    (sum, medicine) => sum + medicine.unit_price * medicine.stock_quantity,
    0,
  ),
  inStockCount: medicines.filter((medicine) => medicine.status === "In Stock")
    .length,
  lowStockCount: medicines.filter(
    (medicine) =>
      medicine.is_low_stock === 1 || medicine.status === "Low Stock",
  ).length,
});

export const buildMedicinePayload = (
  formData: MedicineFormData,
  clinicId?: number,
): MedicinePayload => ({
  ...(clinicId ? { clinic_id: clinicId } : {}),
  name: formData.name.trim(),
  generic_name: formData.generic_name.trim(),
  manufacturer: formData.manufacturer.trim(),
  category: formData.category.trim(),
  form: formData.form.trim(),
  unit_price: Number(formData.unit_price),
  stock_quantity: Number(formData.stock_quantity),
  reorder_level: Number(formData.reorder_level),
  expiry_date: formData.expiry_date,
  batch_number: formData.batch_number.trim(),
  gst_percent: formData.gst_percent ? Number(formData.gst_percent) : 0,
});

export const getMedicineFormData = (
  medicine: Medicine,
): MedicineFormData => ({
  name: medicine.name,
  generic_name: medicine.generic_name || "",
  manufacturer: medicine.manufacturer,
  category: medicine.category,
  unit_price: String(medicine.unit_price),
  stock_quantity: String(medicine.stock_quantity),
  reorder_level: String(medicine.reorder_level),
  expiry_date: String(medicine.expiry_date || "").split("T")[0] || "",
  batch_number: medicine.batch_number,
  form: medicine.form || "",
  gst_percent: medicine.gst_percent ? String(medicine.gst_percent) : "",
});

export const formatMedicineExpiryDate = (value?: string) => {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Invalid date" : format(date, "dd MMM yyyy");
};
