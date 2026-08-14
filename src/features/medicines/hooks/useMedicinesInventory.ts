import { useEffect, useMemo, useState } from "react";
import { filterMedicines, getMedicineCategories, getMedicineStats } from "@/features/medicines/helpers";
import { useMedicineActions } from "@/features/medicines/hooks/useMedicineActions";
import { useMedicineData } from "@/features/medicines/hooks/useMedicineData";
import { useMedicineSession } from "@/features/medicines/hooks/useMedicineSession";
import { defaultVisibleColumns } from "@/features/medicines/constants";
import type { MedicineVisibleColumns } from "@/features/medicines/types";
import { useSearchParams } from "react-router-dom";

export function useMedicinesInventory() {
  const [searchParams] = useSearchParams();
  const showLowStock = searchParams.get("stock") === "low";
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState(
    showLowStock ? "Low Stock" : "all",
  );
  const [visibleColumns, setVisibleColumns] = useState(defaultVisibleColumns);

  const session = useMedicineSession();
  useEffect(() => {
    const clinicId = Number(searchParams.get("clinic_id"));
    if (Number.isFinite(clinicId) && clinicId > 0 && clinicId !== session.clinicId) {
      session.setClinicId(clinicId);
    }
  }, [searchParams, session.clinicId, session.setClinicId]);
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
