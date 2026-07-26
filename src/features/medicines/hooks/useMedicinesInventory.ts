import { useMemo, useState } from "react";
import { filterMedicines, getMedicineCategories, getMedicineStats } from "@/features/medicines/helpers";
import { useMedicineActions } from "@/features/medicines/hooks/useMedicineActions";
import { useMedicineData } from "@/features/medicines/hooks/useMedicineData";
import { useMedicineSession } from "@/features/medicines/hooks/useMedicineSession";
import { defaultVisibleColumns } from "@/features/medicines/constants";
import type { MedicineVisibleColumns } from "@/features/medicines/types";

export function useMedicinesInventory() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [showLowStock] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState(defaultVisibleColumns);

  const session = useMedicineSession();
  const data = useMedicineData({
    clinicId: session.clinicId,
    searchQuery,
    showLowStock,
    token: session.token,
  });
  const actions = useMedicineActions({
    clinicId: session.clinicId,
    currentPage: data.pagination.currentPage,
    onReload: data.loadMedicines,
    token: session.token,
  });

  const filteredMedicines = useMemo(
    () => filterMedicines(data.medicines, selectedCategory, selectedStatus),
    [data.medicines, selectedCategory, selectedStatus],
  );

  return {
    ...actions,
    ...data,
    ...session,
    categories: getMedicineCategories(data.medicines),
    filteredMedicines,
    loading: {
      action: actions.actionLoading,
      auth: session.authLoading,
      medicines: data.medicinesLoading,
    },
    onClinicChange: session.setClinicId,
    onSearchChange: setSearchQuery,
    onSelectedCategoryChange: setSelectedCategory,
    onSelectedStatusChange: setSelectedStatus,
    onToggleColumn: (column: keyof MedicineVisibleColumns) =>
      setVisibleColumns((prev) => ({ ...prev, [column]: !prev[column] })),
    searchQuery,
    selectedCategory,
    selectedStatus,
    stats: getMedicineStats(data.medicines),
    visibleColumns,
  };
}
