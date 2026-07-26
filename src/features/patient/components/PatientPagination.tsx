import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PAGINATION_VISIBILITY_THRESHOLD } from "@/config/pagination";

interface PatientPaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  limit: number;
  loading: boolean;
  onLimitChange: (limit: number) => void;
  onPageChange: (page: number) => void;
}

const getPageNumbers = (currentPage: number, totalPages: number) => {
  if (totalPages <= 5) return Array.from({ length: totalPages }, (_, index) => index + 1);
  if (currentPage <= 3) return [1, 2, 3, 4, -1, totalPages];
  if (currentPage >= totalPages - 2) return [1, -1, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  return [1, -1, currentPage - 1, currentPage, currentPage + 1, -1, totalPages];
};

export const PatientPagination = ({
  currentPage,
  totalPages,
  totalItems,
  limit,
  loading,
  onLimitChange,
  onPageChange,
}: PatientPaginationProps) => {
  if (totalItems <= PAGINATION_VISIBILITY_THRESHOLD) return null;

  return (
    <div className="mt-4 flex flex-col gap-3 border-t pt-4 sm:gap-4">
      <div className="text-center text-sm text-muted-foreground sm:text-left">
        Showing {(currentPage - 1) * limit + 1} to {Math.min(currentPage * limit, totalItems)} of {totalItems} patients
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground whitespace-nowrap">Rows per page:</span>
          <Select value={String(limit)} onValueChange={(value) => onLimitChange(Number(value))} disabled={loading}>
            <SelectTrigger className="w-20 h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["5", "10", "20", "50"].map((value) => (
                <SelectItem key={value} value={value}>{value}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Pagination className="w-full sm:w-auto">
          <PaginationContent className="flex flex-wrap items-center justify-center gap-1 sm:justify-end">
            <PaginationItem>
              <PaginationPrevious
                href="#"
                onClick={(event) => {
                  event.preventDefault();
                  if (!loading && currentPage > 1) onPageChange(currentPage - 1);
                }}
                className={currentPage === 1 || loading ? "pointer-events-none opacity-50" : ""}
              />
            </PaginationItem>
            {getPageNumbers(currentPage, totalPages).map((page, index) =>
              page === -1 ? (
                <PaginationItem key={`ellipsis-${index}`}><PaginationEllipsis /></PaginationItem>
              ) : (
                <PaginationItem key={`${page}-${index}`}>
                  <PaginationLink
                    href="#"
                    isActive={page === currentPage}
                    onClick={(event) => {
                      event.preventDefault();
                      if (!loading && page !== currentPage) onPageChange(page);
                    }}
                  >
                    {page}
                  </PaginationLink>
                </PaginationItem>
              ),
            )}
            <PaginationItem>
              <PaginationNext
                href="#"
                onClick={(event) => {
                  event.preventDefault();
                  if (!loading && currentPage < totalPages) onPageChange(currentPage + 1);
                }}
                className={currentPage === totalPages || loading ? "pointer-events-none opacity-50" : ""}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
    </div>
  );
};
