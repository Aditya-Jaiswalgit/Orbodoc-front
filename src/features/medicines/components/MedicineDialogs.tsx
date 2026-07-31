import type { ChangeEvent, DragEvent, RefObject } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileCheck2,
  FileSpreadsheet,
  Loader2,
  Package,
  Pill,
  Plus,
  RefreshCw,
  ShieldCheck,
  Table2,
  Upload,
  UploadCloud,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MedicineFormFields } from "@/features/medicines/components/MedicineFormFields";
import {
  MAX_EXCEL_FILE_SIZE_MB,
  medicineImportColumns,
} from "@/features/medicines/constants";
import type {
  Medicine,
  MedicineFormData,
  MedicineFormErrors,
  MedicineImportPreview,
  MedicineStockUpdateState,
} from "@/features/medicines/types";

type MedicineDialogsProps = {
  errors: MedicineFormErrors;
  formData: MedicineFormData;
  isAddDialogOpen: boolean;
  isEditDialogOpen: boolean;
  isImportDialogOpen: boolean;
  importPreview: MedicineImportPreview | null;
  importPreviewError: string;
  importPreviewLoading: boolean;
  isStockDialogOpen: boolean;
  loadingAction: boolean;
  selectedExcelFile: File | null;
  selectedMedicine: Medicine | null;
  stockUpdate: MedicineStockUpdateState;
  onAddDialogChange: (open: boolean) => void;
  onAddMedicine: () => void;
  onEditDialogChange: (open: boolean) => void;
  onFieldChange: (field: keyof MedicineFormData, value: string) => void;
  onImportDialogChange: (open: boolean) => void;
  onExcelFileChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onExcelFileSelect: (file: File | null) => void | Promise<void>;
  onStockDialogChange: (open: boolean) => void;
  onStockUpdateChange: (value: MedicineStockUpdateState) => void;
  onUpdateMedicine: () => void;
  onUpdateStock: () => void;
  onUploadExcel: () => void;
  excelInputRef: RefObject<HTMLInputElement | null>;
};

export function MedicineDialogs({
  errors,
  formData,
  isAddDialogOpen,
  isEditDialogOpen,
  isImportDialogOpen,
  importPreview,
  importPreviewError,
  importPreviewLoading,
  isStockDialogOpen,
  loadingAction,
  selectedExcelFile,
  selectedMedicine,
  stockUpdate,
  onAddDialogChange,
  onAddMedicine,
  onEditDialogChange,
  onExcelFileChange,
  onExcelFileSelect,
  onFieldChange,
  onImportDialogChange,
  onStockDialogChange,
  onStockUpdateChange,
  onUpdateMedicine,
  onUpdateStock,
  onUploadExcel,
  excelInputRef,
}: MedicineDialogsProps) {
  const canImport = Boolean(
    selectedExcelFile &&
      importPreview &&
      !importPreviewLoading &&
      importPreview.missingColumns.length === 0 &&
      importPreview.validRows > 0,
  );

  const handleFileDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (loadingAction || importPreviewLoading) return;
    void onExcelFileSelect(event.dataTransfer.files?.[0] || null);
  };

  return (
    <>
      <Dialog open={isAddDialogOpen} onOpenChange={onAddDialogChange}>
        <DialogContent className="flex h-[calc(100dvh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-none flex-col gap-0 overflow-hidden rounded-md border border-slate-200 border-t-4 border-t-teal-500 p-0 shadow-2xl sm:h-auto sm:max-h-[94dvh] sm:w-[calc(100vw-2rem)] sm:max-w-2xl">
          <DialogHeader className="shrink-0 border-b border-slate-200 bg-white px-4 py-4 pr-12 text-left sm:px-6 sm:py-5 sm:pr-14">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-teal-600 text-white shadow-sm sm:h-11 sm:w-11">
                <Pill className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-lg text-slate-950 sm:text-xl">
                  Add New Medicine
                </DialogTitle>
                <DialogDescription className="mt-1 truncate text-sm">
                  Enter medicine details manually
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-white px-4 py-5 sm:px-6 sm:py-6">
            <MedicineFormFields errors={errors} formData={formData} onChange={onFieldChange} />
          </div>

          <DialogFooter className="shrink-0 flex-row gap-2 border-t border-slate-200 bg-white px-4 py-3 sm:px-6 sm:py-4 sm:space-x-0">
            <Button type="button" variant="outline" className="h-11 flex-1 border-slate-300 sm:flex-none sm:min-w-28" onClick={() => onAddDialogChange(false)}>
              Cancel
            </Button>
            <Button type="button" className="h-11 flex-1 bg-teal-600 text-white hover:bg-teal-700 sm:flex-none sm:min-w-36" onClick={onAddMedicine} disabled={loadingAction}>
              {loadingAction ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Adding...
                </>
              ) : (
                "Add Medicine"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isImportDialogOpen} onOpenChange={onImportDialogChange}>
        <DialogContent className="flex max-h-[92vh] w-[calc(100vw-1.5rem)] max-w-6xl flex-col gap-0 overflow-hidden border-0 p-0 shadow-2xl sm:rounded-2xl">
          <DialogHeader className="shrink-0 border-b bg-gradient-to-r from-emerald-50 via-white to-cyan-50 px-5 py-5 pr-12 sm:px-7">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm shadow-emerald-200">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-xl text-slate-900 sm:text-2xl">
                  Import Medicine Data
                </DialogTitle>
                <DialogDescription className="mt-1 text-sm text-slate-600">
                  Upload, review and confirm your inventory before anything is imported.
                </DialogDescription>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2 text-xs font-medium sm:max-w-lg">
              {["1. Upload", "2. Preview", "3. Import"].map((step, index) => {
                const active =
                  index === 0 ||
                  (index === 1 && Boolean(selectedExcelFile)) ||
                  (index === 2 && canImport);
                const complete =
                  (index === 0 && Boolean(selectedExcelFile)) ||
                  (index === 1 && canImport);
                return (
                  <div key={step} className="space-y-1.5">
                    <div
                      className={`h-1.5 rounded-full ${
                        active ? "bg-emerald-500" : "bg-slate-200"
                      }`}
                    />
                    <span className={active ? "text-emerald-700" : "text-slate-400"}>
                      {complete ? (index === 0 ? "✓ Uploaded" : "✓ Reviewed") : step}
                    </span>
                  </div>
                );
              })}
            </div>
          </DialogHeader>

          <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50/70 p-4 sm:p-6">
            <input
              ref={excelInputRef}
              type="file"
              className="hidden"
              accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
              onChange={onExcelFileChange}
              disabled={loadingAction || importPreviewLoading}
            />

            {!selectedExcelFile ? (
              <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,.7fr)]">
                <div
                  className="group flex min-h-64 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-emerald-200 bg-white p-7 text-center transition hover:border-emerald-400 hover:bg-emerald-50/40"
                  role="button"
                  tabIndex={0}
                  onClick={() => excelInputRef.current?.click()}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      excelInputRef.current?.click();
                    }
                  }}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={handleFileDrop}
                >
                  <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 transition group-hover:scale-105">
                    <UploadCloud className="h-8 w-8" />
                  </div>
                  <p className="text-lg font-semibold text-slate-900">
                    Drop your Excel file here
                  </p>
                  <p className="mt-1 text-sm text-slate-500">or click to browse from your device</p>
                  <div className="mt-5 rounded-full border bg-slate-50 px-4 py-2 text-xs font-medium text-slate-600">
                    .xlsx or .xls · maximum {MAX_EXCEL_FILE_SIZE_MB} MB
                  </div>
                </div>

                <div className="rounded-2xl border bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">Required columns</p>
                      <p className="mt-1 text-xs text-slate-500">Use these exact headers in row 1</p>
                    </div>
                    <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-100">
                      {medicineImportColumns.length} columns
                    </Badge>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {medicineImportColumns.map((column) => (
                      <Badge key={column} variant="outline" className="border-slate-200 bg-slate-50 font-mono text-[11px] text-slate-600">
                        {column}
                      </Badge>
                    ))}
                  </div>
                  <div className="mt-5 flex gap-2 rounded-xl bg-emerald-50 p-3 text-xs leading-5 text-emerald-800">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                    Duplicate rule: the same batch number in the selected clinic will be updated, not inserted again.
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-col gap-3 rounded-2xl border bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                      {importPreviewLoading ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : (
                        <FileCheck2 className="h-5 w-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">{selectedExcelFile.name}</p>
                      <p className="text-xs text-slate-500">
                        {(selectedExcelFile.size / 1024).toFixed(1)} KB
                        {importPreview?.sheetName ? ` · Sheet: ${importPreview.sheetName}` : ""}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="gap-2"
                    onClick={() => excelInputRef.current?.click()}
                    disabled={loadingAction || importPreviewLoading}
                  >
                    <RefreshCw className="h-4 w-4" />
                    Change file
                  </Button>
                </div>

                {importPreviewLoading ? (
                  <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border bg-white p-8 text-center shadow-sm">
                    <Loader2 className="h-9 w-9 animate-spin text-emerald-600" />
                    <p className="mt-4 font-semibold text-slate-900">Preparing your preview</p>
                    <p className="mt-1 text-sm text-slate-500">Reading and validating medicine rows...</p>
                  </div>
                ) : importPreview ? (
                  <>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <div className="rounded-2xl border bg-white p-4 shadow-sm">
                        <div className="flex items-center gap-2 text-sm text-slate-500"><Table2 className="h-4 w-4" /> Total rows</div>
                        <p className="mt-2 text-2xl font-bold text-slate-900">{importPreview.totalRows}</p>
                      </div>
                      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                        <div className="flex items-center gap-2 text-sm text-emerald-700"><CheckCircle2 className="h-4 w-4" /> New records</div>
                        <p className="mt-2 text-2xl font-bold text-emerald-800">{importPreview.insertRows}</p>
                      </div>
                      <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4">
                        <div className="flex items-center gap-2 text-sm text-blue-700"><RefreshCw className="h-4 w-4" /> Will update</div>
                        <p className="mt-2 text-2xl font-bold text-blue-800">{importPreview.updateRows}</p>
                      </div>
                      <div className={`rounded-2xl border p-4 ${importPreview.invalidRows ? "border-amber-200 bg-amber-50/70" : "bg-white"}`}>
                        <div className={`flex items-center gap-2 text-sm ${importPreview.invalidRows ? "text-amber-700" : "text-slate-500"}`}><AlertCircle className="h-4 w-4" /> Will skip</div>
                        <p className={`mt-2 text-2xl font-bold ${importPreview.invalidRows ? "text-amber-800" : "text-slate-900"}`}>{importPreview.invalidRows}</p>
                      </div>
                    </div>

                    {importPreviewError && (
                      <div className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{importPreviewError}</span>
                      </div>
                    )}

                    <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
                      <div className="flex flex-col gap-2 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="font-semibold text-slate-900">Medicine preview</p>
                          <p className="text-xs text-slate-500">Check the data below before importing</p>
                        </div>
                        <Badge variant="outline" className="w-fit">
                          Showing {Math.min(importPreview.rows.length, 100)} of {importPreview.rows.length}
                        </Badge>
                      </div>
                      <div className="max-h-[340px] overflow-auto">
                        <table className="w-full min-w-[1120px] text-left text-xs">
                          <thead className="sticky top-0 z-10 bg-slate-100 text-slate-600 shadow-sm">
                            <tr>
                              <th className="w-14 px-3 py-3 font-semibold">Row</th>
                              {medicineImportColumns.map((column) => (
                                <th key={column} className="whitespace-nowrap px-3 py-3 font-semibold">{column}</th>
                              ))}
                              <th className="px-3 py-3 font-semibold">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y">
                            {importPreview.rows.slice(0, 100).map((row) => (
                              <tr key={row.rowNumber} className={row.action === "skip" ? "bg-amber-50/70" : row.action === "update" ? "bg-blue-50/60" : "hover:bg-slate-50"}>
                                <td className="px-3 py-3 font-medium text-slate-500">{row.rowNumber}</td>
                                {medicineImportColumns.map((column) => (
                                  <td key={column} className="max-w-48 truncate px-3 py-3 text-slate-700" title={row.values[column]}>
                                    {row.values[column] || <span className="text-slate-300">—</span>}
                                  </td>
                                ))}
                                <td className="px-3 py-3">
                                  {row.action === "insert" ? (
                                    <span className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" /> Ready</span>
                                  ) : row.action === "update" ? (
                                    <span className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-blue-700"><RefreshCw className="h-3.5 w-3.5" /> Will update</span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-amber-700" title={row.issue}><AlertCircle className="h-3.5 w-3.5" /> {row.issue || "Will skip"}</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex min-h-56 items-center justify-center rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
                    <div><AlertCircle className="mx-auto mb-2 h-7 w-7" />{importPreviewError || "Preview could not be generated"}</div>
                  </div>
                )}
              </div>
            )}
          </div>

          <DialogFooter className="shrink-0 border-t bg-white px-4 py-4 sm:items-center sm:justify-between sm:px-6">
            <p className="hidden text-xs text-slate-500 sm:block">
              {canImport
                ? `${importPreview?.validRows} medicines are ready to import`
                : "Select a valid file to continue"}
            </p>
            <div className="flex w-full gap-2 sm:w-auto">
              <Button variant="outline" className="flex-1 sm:flex-none" onClick={() => onImportDialogChange(false)} disabled={loadingAction}>
                Cancel
              </Button>
              <Button className="flex-1 gap-2 bg-emerald-600 hover:bg-emerald-700 sm:flex-none" onClick={onUploadExcel} disabled={loadingAction || !canImport}>
                {loadingAction ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Importing...</>
                ) : (
                  <><Upload className="h-4 w-4" /> Import {importPreview?.validRows || ""} medicines</>
                )}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditDialogOpen} onOpenChange={onEditDialogChange}>
        <DialogContent className="flex h-[calc(100dvh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-none flex-col gap-0 overflow-hidden rounded-md border border-slate-200 border-t-4 border-t-teal-500 p-0 shadow-2xl sm:h-auto sm:max-h-[94dvh] sm:w-[calc(100vw-2rem)] sm:max-w-2xl">
          <DialogHeader className="shrink-0 border-b border-slate-200 bg-white px-4 py-4 pr-12 text-left sm:px-6 sm:py-5 sm:pr-14">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-teal-600 text-white shadow-sm sm:h-11 sm:w-11">
                <Pill className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-lg text-slate-950 sm:text-xl">
                  Edit Medicine
                </DialogTitle>
                <DialogDescription className="mt-1 truncate text-sm">
                  Update the medicine details
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-white px-4 py-5 sm:px-6 sm:py-6">
            <MedicineFormFields errors={errors} formData={formData} onChange={onFieldChange} />
          </div>

          <DialogFooter className="shrink-0 flex-row gap-2 border-t border-slate-200 bg-white px-4 py-3 sm:px-6 sm:py-4 sm:space-x-0">
            <Button type="button" variant="outline" className="h-11 flex-1 border-slate-300 sm:flex-none sm:min-w-28" onClick={() => onEditDialogChange(false)}>
              Cancel
            </Button>
            <Button type="button" className="h-11 flex-1 bg-teal-600 text-white hover:bg-teal-700 sm:flex-none sm:min-w-36" onClick={onUpdateMedicine} disabled={loadingAction}>
              {loadingAction ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Medicine"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isStockDialogOpen} onOpenChange={onStockDialogChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Stock</DialogTitle>
            <DialogDescription>
              Current stock: {selectedMedicine?.stock_quantity} units
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="flex gap-4">
              <Button
                variant={stockUpdate.type === "add" ? "default" : "outline"}
                className="flex-1"
                onClick={() => onStockUpdateChange({ ...stockUpdate, type: "add" })}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Stock
              </Button>
              <Button
                variant={stockUpdate.type === "remove" ? "default" : "outline"}
                className="flex-1"
                onClick={() =>
                  onStockUpdateChange({ ...stockUpdate, type: "remove" })
                }
              >
                <Package className="mr-2 h-4 w-4" />
                Remove Stock
              </Button>
            </div>

            <div className="space-y-2">
              <Label>Quantity</Label>
              <Input
                type="number"
                min="1"
                value={stockUpdate.quantity}
                onChange={(event) =>
                  onStockUpdateChange({
                    ...stockUpdate,
                    quantity: event.target.value,
                  })
                }
                placeholder="Enter quantity"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => onStockDialogChange(false)}>
              Cancel
            </Button>
            <Button onClick={onUpdateStock} disabled={loadingAction}>
              {loadingAction ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Stock"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
