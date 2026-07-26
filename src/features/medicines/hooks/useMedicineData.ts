import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useDebounce } from "@/hooks/useDebounce";
import { defaultPagination } from "@/features/medicines/constants";
import { fetchMedicinesPage } from "@/features/medicines/services/medicinesApi";
import type { Medicine, MedicinePaginationState } from "@/features/medicines/types";

type UseMedicineDataParams = {
  clinicId: number;
  searchQuery: string;
  showLowStock: boolean;
  token: string;
};

export function useMedicineData({
  clinicId,
  searchQuery,
  showLowStock,
  token,
}: UseMedicineDataParams) {
  const debouncedSearch = useDebounce(searchQuery, 500);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [medicinesLoading, setMedicinesLoading] = useState(false);
  const [pagination, setPagination] = useState<MedicinePaginationState>(
    defaultPagination,
  );

  const loadMedicines = useCallback(
    async (page = 1, limit = pagination.limit) => {
      if (!token) return;

      setMedicinesLoading(true);
      try {
        const result = await fetchMedicinesPage({
          clinicId,
          limit,
          page,
          searchQuery: debouncedSearch.trim(),
          showLowStock,
          token,
        });
        setMedicines(result.items);
        setPagination(result.pagination);
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Failed to load medicines",
        );
      } finally {
        setMedicinesLoading(false);
      }
    },
    [clinicId, debouncedSearch, pagination.limit, showLowStock, token],
  );

  useEffect(() => {
    if (!token) return;
    setPagination((prev) => ({ ...prev, currentPage: 1 }));
    void loadMedicines(1);
  }, [clinicId, debouncedSearch, loadMedicines, token]);

  const handlePageChange = useCallback(
    (page: number) => {
      if (page < 1 || page > pagination.totalPages) return;
      setPagination((prev) => ({ ...prev, currentPage: page }));
      void loadMedicines(page);
    },
    [loadMedicines, pagination.totalPages],
  );

  const handleLimitChange = useCallback(
    (limit: number) => {
      setPagination((prev) => ({ ...prev, currentPage: 1, limit }));
      void loadMedicines(1, limit);
    },
    [loadMedicines],
  );

  return {
    handleLimitChange,
    handlePageChange,
    loadMedicines,
    medicines,
    medicinesLoading,
    pagination,
  };
}
