import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { RefreshButton } from "@/components/common/RefreshButton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TestTube, Loader2, Upload } from "lucide-react";
import { ListPagination } from "@/components/ui/list-pagination";
import { useClientPagination } from "@/hooks/useClientPagination";
import { toast } from "sonner";
import { useObjectPermission } from "@/features/permissions/useObjectPermission";
import {
  createLabReportJson,
  createLabReportWithFile,
  fetchLabReportById,
  fetchLabReports,
  type LabReportRecord,
  updateLabReport,
} from "@/features/lab/services/labApi";

export default function LabReportsPage() {
  const [searchParams] = useSearchParams();
  const dashboardClinicId = String(searchParams.get("clinic_id") || "").trim();
  const dashboardDate = String(searchParams.get("date") || "").trim();
  const dashboardDateFrom = String(searchParams.get("date_from") || "").trim();
  const dashboardDateTo = String(searchParams.get("date_to") || "").trim();
  const reportPermission = useObjectPermission("Lab Reports");
  const [loading, setLoading] = useState(false);
  const [reports, setReports] = useState<LabReportRecord[]>([]);
  const filteredReports = useMemo(
    () =>
      reports.filter((report) => {
        const dateKey = String(report.uploaded_at || report.created_at || "").slice(0, 10);
        if (dashboardDate) return dateKey === dashboardDate;
        if (dashboardDateFrom && dateKey < dashboardDateFrom) return false;
        if (dashboardDateTo && dateKey > dashboardDateTo) return false;
        return true;
      }),
    [reports, dashboardDate, dashboardDateFrom, dashboardDateTo],
  );
  const reportPagination = useClientPagination(filteredReports);
  const [reportFile, setReportFile] = useState<File | null>(null);

  const [newReport, setNewReport] = useState({
    lab_test_id: "",
    lab_technician_id: "",
    report_data: '{"HbA1c":"6.8%"}',
    remarks: "",
    reference_range: "",
    is_abnormal: "0",
  });

  const [reportUpdate, setReportUpdate] = useState({ id: "", remarks: "" });

  const loadData = async () => {
    setLoading(true);
    try {
      const reportsRes = await fetchLabReports(dashboardClinicId || undefined, {
        limit: 500,
      });
      setReports(reportsRes.data || []);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load lab reports");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (reportPermission.canView) {
      void loadData();
    }
  }, []);

  const handleCreateReport = async () => {
    try {
      if (reportFile) {
        await createLabReportWithFile({
          lab_test_id: Number(newReport.lab_test_id),
          lab_technician_id: newReport.lab_technician_id ? Number(newReport.lab_technician_id) : undefined,
          report_file: reportFile,
        });
      } else {
        await createLabReportJson({
          lab_test_id: Number(newReport.lab_test_id),
          lab_technician_id: newReport.lab_technician_id ? Number(newReport.lab_technician_id) : undefined,
          report_data: JSON.parse(newReport.report_data || "{}"),
          remarks: newReport.remarks || undefined,
          reference_range: newReport.reference_range || undefined,
          is_abnormal: Number(newReport.is_abnormal || "0"),
        });
      }
      toast.success("Report created");
      await loadData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create report");
    }
  };

  const handleUpdateReport = async () => {
    try {
      await updateLabReport(reportUpdate.id, { remarks: reportUpdate.remarks });
      toast.success("Report updated");
      await loadData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update report");
    }
  };

  const handleViewReport = async (id: number) => {
    try {
      const res = await fetchLabReportById(id);
      toast.info(`Report ${id}: ${res.report.test_name || "Lab Report"}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to fetch report details");
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {!reportPermission.canView ? (
          <Card>
            <CardContent className="p-6 text-center text-sm text-muted-foreground">
              You do not have read permission to view lab reports.
            </CardContent>
          </Card>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="flex items-center gap-2 text-2xl font-bold"><TestTube className="h-6 w-6" />Lab Reports</h1>
          <RefreshButton onRefresh={loadData} loading={loading} />
        </div>

        {reportPermission.canView && <>
          <Card><CardHeader><CardTitle>Create Report</CardTitle></CardHeader><CardContent className="grid gap-2 md:grid-cols-4">
            <Input placeholder="lab_test_id" value={newReport.lab_test_id} onChange={(e) => setNewReport((p) => ({ ...p, lab_test_id: e.target.value }))} />
            <Input placeholder="lab_technician_id" value={newReport.lab_technician_id} onChange={(e) => setNewReport((p) => ({ ...p, lab_technician_id: e.target.value }))} />
            <Input placeholder='report_data JSON' value={newReport.report_data} onChange={(e) => setNewReport((p) => ({ ...p, report_data: e.target.value }))} className="md:col-span-2" />
            <Input placeholder="remarks" value={newReport.remarks} onChange={(e) => setNewReport((p) => ({ ...p, remarks: e.target.value }))} />
            <Input placeholder="reference_range" value={newReport.reference_range} onChange={(e) => setNewReport((p) => ({ ...p, reference_range: e.target.value }))} />
            <Input placeholder="is_abnormal (0/1)" value={newReport.is_abnormal} onChange={(e) => setNewReport((p) => ({ ...p, is_abnormal: e.target.value }))} />
            <Input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setReportFile(e.target.files?.[0] || null)} />
            <Button className="md:col-span-4" onClick={() => void handleCreateReport()} disabled={!reportPermission.canAdd}>
              <Upload className="mr-2 h-4 w-4" />POST /labs/reports {reportFile ? "(form-data)" : "(json)"}
            </Button>
          </CardContent></Card>

          <Card><CardHeader><CardTitle>Update Report</CardTitle></CardHeader><CardContent className="grid gap-2 md:grid-cols-4">
            <Input placeholder="report_id" value={reportUpdate.id} onChange={(e) => setReportUpdate((p) => ({ ...p, id: e.target.value }))} />
            <Input placeholder="remarks" value={reportUpdate.remarks} onChange={(e) => setReportUpdate((p) => ({ ...p, remarks: e.target.value }))} className="md:col-span-2" />
            <Button onClick={() => void handleUpdateReport()} disabled={!reportPermission.canEdit}>PUT /labs/reports/:id</Button>
          </CardContent></Card>

          <Card><CardHeader><CardTitle>Reports ({filteredReports.length})</CardTitle></CardHeader><CardContent>
            <Table><TableHeader><TableRow><TableHead>ID</TableHead><TableHead>Test</TableHead><TableHead>Technician</TableHead><TableHead>Abnormal</TableHead><TableHead>Uploaded</TableHead><TableHead /></TableRow></TableHeader>
              <TableBody>{reportPagination.paginatedItems.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.id}</TableCell>
                  <TableCell>{r.test_name || r.lab_test_id}</TableCell>
                  <TableCell>{r.technician_name || r.lab_technician_id || "-"}</TableCell>
                  <TableCell><Badge variant={Number(r.is_abnormal) ? "destructive" : "outline"}>{Number(r.is_abnormal) ? "Yes" : "No"}</Badge></TableCell>
                  <TableCell>{r.uploaded_at ? new Date(r.uploaded_at).toLocaleString() : "-"}</TableCell>
                  <TableCell><Button size="sm" variant="outline" onClick={() => void handleViewReport(r.id)}>GET /reports/{r.id}</Button></TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
            <ListPagination
              currentPage={reportPagination.currentPage}
              itemLabel="reports"
              onPageChange={reportPagination.setCurrentPage}
              onPageSizeChange={reportPagination.setPageSize}
              pageSize={reportPagination.pageSize}
              totalItems={filteredReports.length}
            />
          </CardContent></Card>
        </>}
      </div>
    </DashboardLayout>
  );
}
