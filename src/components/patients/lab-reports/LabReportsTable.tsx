import { format } from "date-fns";
import { Download, Edit, FileText, Printer, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { ExtendedLabReport } from "@/components/patients/lab-reports/types";
import { PAGINATION_VISIBILITY_THRESHOLD } from "@/config/pagination";

type LabReportsTableProps = {
  currentPage: number;
  loadingReports: boolean;
  onDelete: (id: string) => void;
  onDownload: (report: ExtendedLabReport) => void;
  onEdit: (report: ExtendedLabReport) => void;
  onPageChange: (page: number) => void;
  onPrint: (report: ExtendedLabReport) => void;
  reports: ExtendedLabReport[];
  reportsPerPage: number;
  renderStatusBadge: (status: string) => React.ReactNode;
};

export function LabReportsTable({
  currentPage,
  loadingReports,
  onDelete,
  onDownload,
  onEdit,
  onPageChange,
  onPrint,
  reports,
  reportsPerPage,
  renderStatusBadge,
}: LabReportsTableProps) {
  const totalPages = Math.max(1, Math.ceil(reports.length / reportsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedReports = reports.slice(
    (safeCurrentPage - 1) * reportsPerPage,
    safeCurrentPage * reportsPerPage,
  );

  return (
    <>
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Test Name</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>File</TableHead>
              <TableHead className="w-[200px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loadingReports ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                  Loading lab reports...
                </TableCell>
              </TableRow>
            ) : reports.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                  No lab reports recorded
                </TableCell>
              </TableRow>
            ) : (
              paginatedReports.map((report) => (
                <TableRow key={report.id}>
                  <TableCell>{format(new Date(report.date), "MMM dd, yyyy")}</TableCell>
                  <TableCell>{report.testName}</TableCell>
                  <TableCell>{renderStatusBadge(report.status)}</TableCell>
                  <TableCell>
                    {report.fileName ? (
                      <div className="flex items-center gap-1">
                        <FileText className="h-4 w-4 text-primary" />
                        <span className="max-w-[100px] truncate text-sm">{report.fileName}</span>
                      </div>
                    ) : (
                      <span className="text-sm text-muted-foreground">No file</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => onDownload(report)} title="Download">
                        <Download className="h-4 w-4 text-primary" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => onPrint(report)} title="Print Color Report">
                        <Printer className="h-4 w-4 text-indigo-600" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => onEdit(report)} title="Edit">
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => onDelete(report.id)} title="Delete">
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {reports.length > PAGINATION_VISIBILITY_THRESHOLD ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {(safeCurrentPage - 1) * reportsPerPage + 1} to{" "}
            {Math.min(safeCurrentPage * reportsPerPage, reports.length)} of {reports.length} reports
          </p>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" disabled={safeCurrentPage === 1} onClick={() => onPageChange(Math.max(1, safeCurrentPage - 1))}>
              Previous
            </Button>
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }).map((_, index) => {
                const page = index + 1;
                return (
                  <Button key={page} type="button" variant={safeCurrentPage === page ? "default" : "outline"} size="sm" className="h-8 w-8 p-0" onClick={() => onPageChange(page)}>
                    {page}
                  </Button>
                );
              })}
            </div>
            <Button type="button" variant="outline" size="sm" disabled={safeCurrentPage === totalPages} onClick={() => onPageChange(Math.min(totalPages, safeCurrentPage + 1))}>
              Next
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}
