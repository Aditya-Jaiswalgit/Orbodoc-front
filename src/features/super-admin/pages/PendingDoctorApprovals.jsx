import { useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useAuth } from "@/contexts/AuthContext";
import { isSuperAdminRole } from "@/features/permissions/permissionUtils";
import { apiRequest } from "@/services/api/client";
import { toast } from "sonner";
import { Loader2, ShieldCheck, UserRoundX } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ListPagination } from "@/components/ui/list-pagination";
import { useClientPagination } from "@/hooks/useClientPagination";

function normalizePendingDoctors(payload) {
  if (Array.isArray(payload)) {
    return payload;
  }

  if (payload && typeof payload === "object") {
    const rows =
      payload.doctors ||
      payload.items ||
      payload.rows ||
      payload.result ||
      payload.data ||
      [];

    return Array.isArray(rows) ? rows : [];
  }

  return [];
}

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function PendingDoctorApprovals() {
  const { role } = useAuth();
  const isSuperAdmin = useMemo(() => isSuperAdminRole(role), [role]);

  const [pendingDoctors, setPendingDoctors] = useState([]);
  const [approvedDoctors, setApprovedDoctors] = useState([]);
  const [activeTab, setActiveTab] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [approvingDoctor, setApprovingDoctor] = useState(null);
  const [rejectingDoctor, setRejectingDoctor] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [submittingId, setSubmittingId] = useState(null);
  const [search, setSearch] = useState("");

  const loadPendingDoctors = async () => {
    const [pendingResponse, approvedResponse] = await Promise.all([
      apiRequest("/doctors/pending-approval"),
      apiRequest("/doctors/approved"),
    ]);

    setPendingDoctors(normalizePendingDoctors(pendingResponse));
    setApprovedDoctors(normalizePendingDoctors(approvedResponse));
  };

  useEffect(() => {
    if (!isSuperAdmin) return;
    const loadDoctors = async () => {
      setLoading(true);
      try {
        setError("");
        await loadPendingDoctors();
      } catch (loadError) {
        const message =
          loadError instanceof Error ? loadError.message : "Failed to load doctor approvals";
        setError(message);
        setPendingDoctors([]);
        setApprovedDoctors([]);
      } finally {
        setLoading(false);
      }
    };

    void loadDoctors();
  }, [isSuperAdmin]);

  const filteredPendingDoctors = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return pendingDoctors;

    return pendingDoctors.filter((doctor) =>
      [
        doctor.full_name,
        doctor.email,
        doctor.phone,
        doctor.specialization,
        doctor.qualification,
        doctor.registration_number,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query)),
    );
  }, [pendingDoctors, search]);

  const filteredApprovedDoctors = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return approvedDoctors;

    return approvedDoctors.filter((doctor) =>
      [
        doctor.full_name,
        doctor.email,
        doctor.phone,
        doctor.specialization,
        doctor.qualification,
        doctor.registration_number,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query)),
    );
  }, [approvedDoctors, search]);
  const pendingPagination = useClientPagination(filteredPendingDoctors);
  const approvedPagination = useClientPagination(filteredApprovedDoctors);

  useEffect(() => {
    pendingPagination.setCurrentPage(1);
    approvedPagination.setCurrentPage(1);
  }, [
    activeTab,
    approvedPagination.setCurrentPage,
    pendingPagination.setCurrentPage,
    search,
  ]);

  const removeDoctorFromList = (doctorId) => {
    setPendingDoctors((current) =>
      current.filter((doctor) => Number(doctor.id || doctor.doctor_id) !== Number(doctorId)),
    );
  };

  const handleApproveDoctor = async () => {
    if (!approvingDoctor) return;

    const doctorId = approvingDoctor.id || approvingDoctor.doctor_id;
    setSubmittingId(Number(doctorId));
    try {
      await apiRequest(`/doctors/${doctorId}/approve`, {
        method: "PUT",
      });
      toast.success("Doctor approved successfully");
      setApprovedDoctors((current) => [approvingDoctor, ...current]);
      removeDoctorFromList(doctorId);
      setApprovingDoctor(null);
    } catch (approveError) {
      toast.error(
        approveError instanceof Error
          ? approveError.message
          : "Failed to approve doctor",
      );
    } finally {
      setSubmittingId(null);
    }
  };

  const handleRejectDoctor = async () => {
    if (!rejectingDoctor) return;

    const doctorId = rejectingDoctor.id || rejectingDoctor.doctor_id;
    setSubmittingId(Number(doctorId));
    try {
      await apiRequest(`/doctors/${doctorId}/reject`, {
        method: "PUT",
        body: JSON.stringify({
          rejection_reason: rejectionReason.trim() || undefined,
        }),
      });
      toast.success("Doctor rejected successfully");
      removeDoctorFromList(doctorId);
      setRejectingDoctor(null);
      setRejectionReason("");
    } catch (rejectError) {
      toast.error(
        rejectError instanceof Error
          ? rejectError.message
          : "Failed to reject doctor",
      );
    } finally {
      setSubmittingId(null);
    }
  };

  if (!isSuperAdmin) {
    return (
      <DashboardLayout>
        <Card>
          <CardHeader>
            <CardTitle>Access Restricted</CardTitle>
            <CardDescription>
              Only Super Admin can review pending doctor approvals.
            </CardDescription>
          </CardHeader>
        </Card>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <Card>
          <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <CardTitle className="text-2xl sm:text-3xl">
                Pending Doctor Approvals
              </CardTitle>
              <CardDescription>
                Review pending registrations and monitor approved teleconsultation doctors.
              </CardDescription>
            </div>
            <div className="w-full max-w-sm">
              <Label htmlFor="pending_doctor_search">Search doctors</Label>
              <Input
                id="pending_doctor_search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by name, email, phone, or registration number"
                className="mt-1"
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="mb-5 flex flex-wrap gap-2">
              <Button
                type="button"
                variant={activeTab === "pending" ? "default" : "outline"}
                onClick={() => setActiveTab("pending")}
              >
                Pending ({pendingDoctors.length})
              </Button>
              <Button
                type="button"
                variant={activeTab === "approved" ? "default" : "outline"}
                onClick={() => setActiveTab("approved")}
              >
                Approved ({approvedDoctors.length})
              </Button>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-12 text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading doctor approvals...
              </div>
            ) : error ? (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            ) : activeTab === "pending" && filteredPendingDoctors.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-14 text-center">
                <ShieldCheck className="mb-3 h-10 w-10 text-slate-300" />
                <p className="text-lg font-semibold text-slate-900">
                  No pending approvals
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  All doctor registrations are already reviewed.
                </p>
              </div>
            ) : activeTab === "approved" && filteredApprovedDoctors.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-14 text-center">
                <ShieldCheck className="mb-3 h-10 w-10 text-slate-300" />
                <p className="text-lg font-semibold text-slate-900">
                  No approved doctors
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Approved teleconsultation doctors will appear here.
                </p>
              </div>
            ) : activeTab === "pending" ? (
              <div className="rounded-lg border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Doctor</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Specialization</TableHead>
                      <TableHead>Qualification</TableHead>
                      <TableHead>Registration No.</TableHead>
                      <TableHead>Consultation Fee</TableHead>
                      <TableHead>Registered</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingPagination.paginatedItems.map((doctor) => {
                      const doctorId = doctor.id || doctor.doctor_id;
                      const isSubmitting = submittingId === Number(doctorId);

                      return (
                        <TableRow key={String(doctorId)}>
                          <TableCell>
                            <div className="space-y-1">
                              <p className="font-medium text-foreground">
                                {doctor.full_name || "-"}
                              </p>
                              <Badge variant="secondary">Pending Review</Badge>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1 text-sm text-muted-foreground">
                              <p>{doctor.email || "-"}</p>
                              <p>{doctor.phone || "-"}</p>
                            </div>
                          </TableCell>
                          <TableCell>{doctor.specialization || "-"}</TableCell>
                          <TableCell>{doctor.qualification || "-"}</TableCell>
                          <TableCell className="font-medium">
                            {doctor.registration_number || "-"}
                          </TableCell>
                          <TableCell>
                            {doctor.consultation_fee != null
                              ? `Rs. ${Number(doctor.consultation_fee).toLocaleString("en-IN")}`
                              : "-"}
                          </TableCell>
                          <TableCell>{formatDate(doctor.created_at)}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                size="sm"
                                onClick={() => setApprovingDoctor(doctor)}
                                disabled={isSubmitting}
                              >
                                {isSubmitting ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  "Approve"
                                )}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                onClick={() => {
                                  setRejectingDoctor(doctor);
                                  setRejectionReason("");
                                }}
                                disabled={isSubmitting}
                              >
                                Reject
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
                <ListPagination
                  currentPage={pendingPagination.currentPage}
                  itemLabel="doctors"
                  onPageChange={pendingPagination.setCurrentPage}
                  onPageSizeChange={pendingPagination.setPageSize}
                  pageSize={pendingPagination.pageSize}
                  totalItems={filteredPendingDoctors.length}
                />
              </div>
            ) : (
              <div className="rounded-lg border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Doctor</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Specialization</TableHead>
                      <TableHead>Qualification</TableHead>
                      <TableHead>Registration No.</TableHead>
                      <TableHead>Consultation Fee</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {approvedPagination.paginatedItems.map((doctor) => {
                      const doctorId = doctor.id || doctor.doctor_id;

                      return (
                        <TableRow key={`approved-${String(doctorId)}`}>
                          <TableCell>
                            <div className="space-y-1">
                              <p className="font-medium text-foreground">
                                {doctor.full_name || "-"}
                              </p>
                              <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                                Approved
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1 text-sm text-muted-foreground">
                              <p>{doctor.email || "-"}</p>
                              <p>{doctor.phone || "-"}</p>
                            </div>
                          </TableCell>
                          <TableCell>{doctor.specialization || "-"}</TableCell>
                          <TableCell>{doctor.qualification || "-"}</TableCell>
                          <TableCell className="font-medium">
                            {doctor.registration_number || "-"}
                          </TableCell>
                          <TableCell>
                            {doctor.consultation_fee != null
                              ? `Rs. ${Number(doctor.consultation_fee).toLocaleString("en-IN")}`
                              : "-"}
                          </TableCell>
                          <TableCell>
                            <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                              Live in Marketplace
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
                <ListPagination
                  currentPage={approvedPagination.currentPage}
                  itemLabel="doctors"
                  onPageChange={approvedPagination.setCurrentPage}
                  onPageSizeChange={approvedPagination.setPageSize}
                  pageSize={approvedPagination.pageSize}
                  totalItems={filteredApprovedDoctors.length}
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <AlertDialog
        open={Boolean(approvingDoctor)}
        onOpenChange={(open) => {
          if (!open) setApprovingDoctor(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve doctor registration?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure registration number{" "}
              <span className="font-semibold text-foreground">
                {approvingDoctor?.registration_number || "-"}
              </span>{" "}
              is valid? This doctor will become available in the marketplace after approval.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={submittingId === Number(approvingDoctor?.id || approvingDoctor?.doctor_id)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void handleApproveDoctor();
              }}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              {submittingId === Number(approvingDoctor?.id || approvingDoctor?.doctor_id) ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Confirm Approve"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog
        open={Boolean(rejectingDoctor)}
        onOpenChange={(open) => {
          if (!open) {
            setRejectingDoctor(null);
            setRejectionReason("");
          }
        }}
      >
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserRoundX className="h-5 w-5 text-rose-600" />
              Reject doctor registration
            </DialogTitle>
            <DialogDescription>
              You can optionally provide a reason for rejecting this registration.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-lg border bg-slate-50 p-3 text-sm">
              <p>
                <span className="font-medium">Doctor:</span>{" "}
                {rejectingDoctor?.full_name || "-"}
              </p>
              <p>
                <span className="font-medium">Registration No.:</span>{" "}
                {rejectingDoctor?.registration_number || "-"}
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="rejection_reason">Rejection Reason (optional)</Label>
              <Textarea
                id="rejection_reason"
                value={rejectionReason}
                onChange={(event) => setRejectionReason(event.target.value)}
                placeholder="Add a note for why this registration is being rejected"
              />
            </div>
          </div>

          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setRejectingDoctor(null);
                setRejectionReason("");
              }}
              disabled={submittingId === Number(rejectingDoctor?.id || rejectingDoctor?.doctor_id)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => void handleRejectDoctor()}
              disabled={submittingId === Number(rejectingDoctor?.id || rejectingDoctor?.doctor_id)}
            >
              {submittingId === Number(rejectingDoctor?.id || rejectingDoctor?.doctor_id) ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Reject Doctor"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
