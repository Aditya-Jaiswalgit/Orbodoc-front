import { useEffect, useMemo, useState } from "react";
import { DEFAULT_PAGE_SIZE } from "@/config/pagination";

export function useClientPagination<T>(items: T[], initialPageSize = DEFAULT_PAGE_SIZE) {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(initialPageSize);
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, pageSize, safePage]);

  const setPageSize = (nextPageSize: number) => {
    setPageSizeState(nextPageSize);
    setCurrentPage(1);
  };

  return {
    currentPage: safePage,
    pageSize,
    paginatedItems,
    setCurrentPage,
    setPageSize,
    totalPages,
  };
}
