import { AlertTriangle } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageLoadingState } from "@/components/loading/BrandedLoaders";
import { Card, CardContent } from "@/components/ui/card";
import { MedicineDialogs } from "@/features/medicines/components/MedicineDialogs";
import { MedicineFiltersCard } from "@/features/medicines/components/MedicineFiltersCard";
import { MedicineInventoryHeader } from "@/features/medicines/components/MedicineInventoryHeader";
import { MedicineStatsGrid } from "@/features/medicines/components/MedicineStatsGrid";
import { MedicineTableCard } from "@/features/medicines/components/MedicineTableCard";
import { useMedicinesInventory } from "@/features/medicines/hooks/useMedicinesInventory";

export default function MedicinesInventoryPageContent() {
  const medicines = useMedicinesInventory();

  if (medicines.loading.auth) {
    return (
      <DashboardLayout>
        <PageLoadingState className="min-h-screen" label="Loading medicines inventory..." />
      </DashboardLayout>
    );
  }

  if (!medicines.token) {
    return (
      <DashboardLayout>
        <div className="flex min-h-screen items-center justify-center">
          <Card className="w-full max-w-md">
            <CardContent className="p-8 text-center">
              <AlertTriangle className="mx-auto mb-4 h-12 w-12 text-amber-500" />
              <p className="mb-2 text-lg font-semibold">Authentication Required</p>
              <p className="text-muted-foreground">
                Please log in to view medicines inventory.
              </p>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="responsive-data-page min-w-0 space-y-4 sm:space-y-6">
        <MedicineInventoryHeader
          clinicId={medicines.clinicId}
          clinicOptions={medicines.clinicOptions}
          onAddClick={medicines.openAddDialog}
          onClinicChange={medicines.onClinicChange}
          onImportClick={medicines.openImportDialog}
        />

        <MedicineStatsGrid
          loading={medicines.loading.medicines}
          pagination={medicines.pagination}
          stats={medicines.stats}
        />

        <MedicineFiltersCard
          categories={medicines.categories}
          searchQuery={medicines.searchQuery}
          selectedCategory={medicines.selectedCategory}
          selectedStatus={medicines.selectedStatus}
          visibleColumns={medicines.visibleColumns}
          onCategoryChange={medicines.onSelectedCategoryChange}
          onSearchChange={medicines.onSearchChange}
          onStatusChange={medicines.onSelectedStatusChange}
          onToggleColumn={medicines.onToggleColumn}
        />

        <MedicineTableCard
          items={medicines.filteredMedicines}
          loading={medicines.loading.medicines}
          pagination={medicines.pagination}
          visibleColumns={medicines.visibleColumns}
          onDelete={medicines.handleDeleteMedicine}
          onEdit={medicines.handleEdit}
          onLimitChange={medicines.handleLimitChange}
          onPageChange={medicines.handlePageChange}
          onStockUpdate={medicines.handleStockUpdate}
        />
      </div>

      <MedicineDialogs
        errors={medicines.errors}
        formData={medicines.formData}
        isAddDialogOpen={medicines.isAddDialogOpen}
        isEditDialogOpen={medicines.isEditDialogOpen}
        isImportDialogOpen={medicines.isImportDialogOpen}
        importPreview={medicines.importPreview}
        importPreviewError={medicines.importPreviewError}
        importPreviewLoading={medicines.importPreviewLoading}
        isStockDialogOpen={medicines.isStockDialogOpen}
        loadingAction={medicines.loading.action}
        selectedExcelFile={medicines.selectedExcelFile}
        selectedMedicine={medicines.selectedMedicine}
        stockUpdate={medicines.stockUpdate}
        onAddDialogChange={medicines.onAddDialogChange}
        onAddMedicine={medicines.handleAddMedicine}
        onEditDialogChange={medicines.onEditDialogChange}
        onExcelFileChange={medicines.handleExcelFileChange}
        onExcelFileSelect={medicines.handleExcelFileSelect}
        onFieldChange={medicines.handleFieldChange}
        onImportDialogChange={medicines.onImportDialogChange}
        onStockDialogChange={medicines.onStockDialogChange}
        onStockUpdateChange={medicines.onStockUpdateChange}
        onUpdateMedicine={medicines.handleUpdateMedicine}
        onUpdateStock={medicines.handleUpdateStock}
        onUploadExcel={medicines.handleUploadExcel}
        excelInputRef={medicines.excelInputRef}
      />
    </DashboardLayout>
  );
}
