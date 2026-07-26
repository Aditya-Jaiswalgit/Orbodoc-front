import type { ChangeEvent } from "react";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { defaultFormData, defaultStockUpdate } from "@/features/medicines/constants";
import { buildMedicinePayload, getMedicineFormData } from "@/features/medicines/helpers";
import { parseMedicineImportFile } from "@/features/medicines/medicineImportPreview";
import {
  createMedicineRequest,
  deleteMedicineRequest,
  fetchExistingMedicineBatches,
  updateMedicineRequest,
  updateMedicineStockRequest,
  uploadMedicinesExcelRequest,
} from "@/features/medicines/services/medicinesApi";
import type {
  Medicine,
  MedicineFormData,
  MedicineFormErrors,
  MedicineImportPreview,
  MedicineStockUpdateState,
} from "@/features/medicines/types";
import {
  validateMedicineExcelFile,
  validateMedicineInventoryField,
  validateMedicineInventoryForm,
} from "@/validation";

type UseMedicineActionsParams = {
  clinicId: number;
  currentPage: number;
  onReload: (page?: number, limit?: number) => Promise<void>;
  token: string;
};

export function useMedicineActions({
  clinicId,
  currentPage,
  onReload,
  token,
}: UseMedicineActionsParams) {
  const excelInputRef = useRef<HTMLInputElement | null>(null);
  const importPreviewRequestRef = useRef(0);
  const [actionLoading, setActionLoading] = useState(false);
  const [errors, setErrors] = useState<MedicineFormErrors>({});
  const [formData, setFormData] = useState(defaultFormData);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isStockDialogOpen, setIsStockDialogOpen] = useState(false);
  const [selectedMedicine, setSelectedMedicine] = useState<Medicine | null>(null);
  const [selectedExcelFile, setSelectedExcelFile] = useState<File | null>(null);
  const [importPreview, setImportPreview] =
    useState<MedicineImportPreview | null>(null);
  const [importPreviewError, setImportPreviewError] = useState("");
  const [importPreviewLoading, setImportPreviewLoading] = useState(false);
  const [stockUpdate, setStockUpdate] =
    useState<MedicineStockUpdateState>(defaultStockUpdate);

  const resetForm = useCallback(() => {
    setFormData(defaultFormData);
    setSelectedMedicine(null);
    setErrors({});
  }, []);

  const resetImportForm = useCallback(() => {
    importPreviewRequestRef.current += 1;
    setSelectedExcelFile(null);
    setImportPreview(null);
    setImportPreviewError("");
    setImportPreviewLoading(false);
    if (excelInputRef.current) {
      excelInputRef.current.value = "";
    }
  }, []);

  const selectExcelFile = useCallback(async (file: File | null) => {
    const requestId = ++importPreviewRequestRef.current;
    setImportPreview(null);
    setImportPreviewError("");

    if (!file) {
      setSelectedExcelFile(null);
      setImportPreviewLoading(false);
      return;
    }

    const validationError = validateMedicineExcelFile(file);
    if (validationError) {
      setImportPreviewError(validationError);
      setSelectedExcelFile(null);
      setImportPreviewLoading(false);
      if (excelInputRef.current) excelInputRef.current.value = "";
      return;
    }

    setSelectedExcelFile(file);
    setImportPreviewLoading(true);

    try {
      let preview = await parseMedicineImportFile(file);
      if (requestId !== importPreviewRequestRef.current) return;

      if (preview.missingColumns.length === 0 && preview.validRows > 0) {
        const existingBatches = await fetchExistingMedicineBatches(
          token,
          clinicId,
          preview.rows
            .filter((row) => row.isValid)
            .map((row) => row.values.batch_number),
        );
        if (requestId !== importPreviewRequestRef.current) return;
        const existingSet = new Set(
          existingBatches.map((batch) => batch.trim().toLocaleLowerCase()),
        );
        const seenBatches = new Set<string>();
        const rows = preview.rows.map((row) => {
          if (!row.isValid) return row;
          const batchKey = row.values.batch_number.trim().toLocaleLowerCase();
          const action = existingSet.has(batchKey) || seenBatches.has(batchKey)
            ? "update" as const
            : "insert" as const;
          seenBatches.add(batchKey);
          return { ...row, action };
        });
        preview = {
          ...preview,
          rows,
          insertRows: rows.filter((row) => row.action === "insert").length,
          updateRows: rows.filter((row) => row.action === "update").length,
        };
      }

      setImportPreview(preview);
      if (!preview.totalRows) {
        setImportPreviewError("No medicine rows were found in this worksheet");
      } else if (preview.missingColumns.length > 0) {
        setImportPreviewError(
          `Missing required columns: ${preview.missingColumns.join(", ")}`,
        );
      } else if (!preview.validRows) {
        setImportPreviewError("Every row is missing a medicine name or batch number");
      }
    } catch (error) {
      if (requestId !== importPreviewRequestRef.current) return;
      const message =
        error instanceof Error ? error.message : "Could not read this Excel file";
      setImportPreviewError(message);
      toast.error(message);
    } finally {
      if (requestId === importPreviewRequestRef.current) {
        setImportPreviewLoading(false);
      }
    }
  }, [clinicId, token]);

  const persistMedicine = useCallback(
    async (action: "add" | "edit") => {
      const nextErrors = validateMedicineInventoryForm(formData);
      setErrors(nextErrors);
      if (Object.keys(nextErrors).length > 0 || !token) return;

      setActionLoading(true);
      try {
        const payload = buildMedicinePayload(
          formData,
          action === "add" ? clinicId : undefined,
        );

        if (action === "add") {
          await createMedicineRequest(token, payload);
          setIsAddDialogOpen(false);
          toast.success("Medicine added successfully");
        } else if (selectedMedicine) {
          await updateMedicineRequest(token, selectedMedicine.id, payload);
          setIsEditDialogOpen(false);
          toast.success("Medicine updated successfully");
        }

        resetForm();
        await onReload(currentPage);
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Failed to save medicine",
        );
      } finally {
        setActionLoading(false);
      }
    },
    [clinicId, currentPage, formData, onReload, resetForm, selectedMedicine, token],
  );

  return {
    actionLoading,
    errors,
    excelInputRef,
    formData,
    isAddDialogOpen,
    isEditDialogOpen,
    isImportDialogOpen,
    importPreview,
    importPreviewError,
    importPreviewLoading,
    isStockDialogOpen,
    selectedExcelFile,
    selectedMedicine,
    stockUpdate,
    handleAddMedicine: () => persistMedicine("add"),
    handleDeleteMedicine: async (medicine: Medicine) => {
      if (!token) return;
      if (!window.confirm(`Are you sure you want to delete "${medicine.name}"?`)) {
        return;
      }

      setActionLoading(true);
      try {
        const result = await deleteMedicineRequest(token, medicine.id);
        toast.success(result?.message || "Medicine deleted successfully");
        await onReload(currentPage);
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Failed to delete medicine",
        );
      } finally {
        setActionLoading(false);
      }
    },
    handleEdit: (medicine: Medicine) => {
      setSelectedMedicine(medicine);
      setFormData(getMedicineFormData(medicine));
      setErrors({});
      setIsEditDialogOpen(true);
    },
    handleExcelFileChange: (event: ChangeEvent<HTMLInputElement>) => {
      void selectExcelFile(event.target.files?.[0] || null);
    },
    handleExcelFileSelect: selectExcelFile,
    handleFieldChange: (field: keyof MedicineFormData, value: string) => {
      setFormData((prev) => ({ ...prev, [field]: value }));
      setErrors((prev) => ({
        ...prev,
        [field]: validateMedicineInventoryField(field, value),
      }));
    },
    handleStockUpdate: (medicine: Medicine) => {
      setSelectedMedicine(medicine);
      setStockUpdate(defaultStockUpdate);
      setIsStockDialogOpen(true);
    },
    handleUpdateMedicine: () => persistMedicine("edit"),
    handleUpdateStock: async () => {
      if (!selectedMedicine || !token) return;
      if (!stockUpdate.quantity || Number.isNaN(Number(stockUpdate.quantity))) {
        toast.error("Please enter a valid quantity");
        return;
      }

      setActionLoading(true);
      try {
        await updateMedicineStockRequest(
          token,
          selectedMedicine.id,
          Number(stockUpdate.quantity),
          stockUpdate.type,
        );
        toast.success("Stock updated successfully");
        setIsStockDialogOpen(false);
        setStockUpdate(defaultStockUpdate);
        await onReload(currentPage);
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Failed to update stock",
        );
      } finally {
        setActionLoading(false);
      }
    },
    handleUploadExcel: async () => {
      if (!token || !selectedExcelFile) return;
      if (
        importPreviewLoading ||
        !importPreview ||
        importPreview.missingColumns.length > 0 ||
        importPreview.validRows === 0
      ) {
        toast.error("Please select a valid Excel file and review its preview");
        return;
      }
      const error = validateMedicineExcelFile(selectedExcelFile);
      if (error) {
        toast.error(error);
        return;
      }

      setActionLoading(true);
      try {
        const result = await uploadMedicinesExcelRequest(
          token,
          clinicId,
          selectedExcelFile,
        );
        toast.success(result.message || "Medicines imported successfully");
        setIsImportDialogOpen(false);
        resetImportForm();
        await onReload(1);
      } catch (uploadError) {
        toast.error(
          uploadError instanceof Error
            ? uploadError.message
            : "Failed to upload Excel file",
        );
      } finally {
        setActionLoading(false);
      }
    },
    onAddDialogChange: (open: boolean) => {
      setIsAddDialogOpen(open);
      if (!open) resetForm();
    },
    onEditDialogChange: (open: boolean) => {
      setIsEditDialogOpen(open);
      if (!open) resetForm();
    },
    onImportDialogChange: (open: boolean) => {
      setIsImportDialogOpen(open);
      if (!open) resetImportForm();
    },
    onStockDialogChange: (open: boolean) => {
      setIsStockDialogOpen(open);
      if (!open) setStockUpdate(defaultStockUpdate);
    },
    onStockUpdateChange: setStockUpdate,
    openAddDialog: () => setIsAddDialogOpen(true),
    openImportDialog: () => setIsImportDialogOpen(true),
  };
}
