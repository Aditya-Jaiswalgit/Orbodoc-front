import { useEffect, useMemo, useRef, useState } from "react";
import { format } from "date-fns";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  CalendarClock,
  Clock3,
  Download,
  Eye,
  Search,
  IndianRupee,
  Loader2,
  PhoneCall,
  Printer,
  Receipt,
  RefreshCcw,
  RotateCcw,
  Stethoscope,
  Video,
} from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RefreshButton } from "@/components/common/RefreshButton";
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { API_ORIGIN, API_ROOT } from "@/config/api";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import type { Appointment } from "@/features/receptionist/book-appointment/types";
import { useObjectPermission } from "@/features/permissions/useObjectPermission";
import { ListPagination } from "@/components/ui/list-pagination";
import { useClientPagination } from "@/hooks/useClientPagination";

type VideoTab = "calls" | "consultancy" | "billing";

type BillListItem = {
  id: string | number;
  clinic_id?: string | number;
  patient_id?: string | number;
  appointment_id?: string | number;
  doctor_id?: string | number;
  rate_per_minute?: number;
  total_minutes?: number;
  gross_amount?: number;
  commission_percent?: number;
  commission_amount?: number;
  doctor_payout_amount?: number;
  payment_source?: string | null;
  payment_status?: string | null;
  settled_at?: string | null;
  created_at?: string | null;
  patient_name?: string;
  patient_phone?: string;
  patient_code?: string;
  doctor_name?: string;
  doctor_type?: string | null;
  specialization?: string | null;
  appointment_date?: string | null;
  appointment_time?: string | null;
  appointment_status?: string | null;
  duration_minutes?: number;
  actual_duration_seconds?: number;
  clinic_name?: string | null;
  clinic_address?: string | null;
  clinic_city?: string | null;
  clinic_state?: string | null;
  clinic_postal_code?: string | null;
  clinic_phone?: string | null;
  clinic_email?: string | null;
  clinic_logo_url?: string | null;
};

type InsufficientBalancePrompt = {
  appointment: Appointment;
  walletBalance: number;
  requiredAmount: number;
};

const tabConfig: Record<
  VideoTab,
  {
    label: string;
    description: string;
    icon: typeof Video;
    path: string;
  }
> = {
  calls: {
    label: "Video Calls",
    description: "Start and monitor live video consultations.",
    icon: Video,
    path: "/video-services/calls",
  },
  consultancy: {
    label: "Consultancy History",
    description: "Review video consultation history and call from each record.",
    icon: Stethoscope,
    path: "/video-services/consultancy",
  },
  billing: {
    label: "Video Billing",
    description: "Create and update video consultation bills through the API.",
    icon: Receipt,
    path: "/video-services/billing",
  },
};

const normalizeRows = <T,>(value: unknown): T[] => {
  if (Array.isArray((value as { data?: unknown })?.data)) {
    return (value as { data: T[] }).data;
  }
  if (Array.isArray(value)) {
    return value as T[];
  }
  return [];
};

const getAuthToken = () =>
  sessionStorage.getItem("token") ||
  sessionStorage.getItem("accessToken") ||
  "";

const getCurrentTab = (pathname: string): VideoTab => {
  if (pathname.endsWith("/consultancy")) return "consultancy";
  if (pathname.endsWith("/billing")) return "billing";
  return "calls";
};

const getVideoServicesBasePath = (pathname: string) =>
  pathname.startsWith("/patient/video-services")
    ? "/patient/video-services"
    : "/video-services";

const formatMoney = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(value) ? value : 0);

const safeNumber = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const formatBillDate = (value?: string | null) => {
  if (!value) return "-";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? String(value)
    : format(parsed, "dd MMM yyyy");
};

const formatDoctorName = (value?: string | null) => {
  const name = String(value || "")
    .replace(/^(?:dr\.?\s*)+/i, "")
    .trim();
  return name ? `Dr. ${name}` : "Doctor";
};

const formatDateTime = (appointment: Appointment) => {
  const dateText = appointment.appointment_date
    ? format(new Date(appointment.appointment_date), "dd MMM yyyy")
    : "-";
  return `${dateText} • ${appointment.appointment_time || "-"}`;
};

const getStatusTone = (status?: string | null) => {
  const normalized = String(status || "").toLowerCase();
  if (["completed", "complete", "paid"].includes(normalized)) return "default";
  if (["pending", "scheduled"].includes(normalized)) return "secondary";
  if (["cancelled", "failed"].includes(normalized)) return "destructive";
  return "outline";
};

const normalizeText = (value: unknown) => String(value || "").trim().toLowerCase();

const matchesAppointmentSearch = (appointment: Appointment, searchText: string) => {
  const query = normalizeText(searchText);
  if (!query) return true;

  return [
    appointment.id,
    appointment.patient_name,
    appointment.patient_phone,
    appointment.patient_code,
    appointment.doctor_name,
    appointment.specialization,
    appointment.reason,
    appointment.video_room_id,
    appointment.status,
    appointment.appointment_date,
    appointment.appointment_time,
  ].some((value) => normalizeText(value).includes(query));
};

const isActiveVideoQueueStatus = (status?: string | null) => {
  const normalized = normalizeText(status);
  return [
    "approved",
    "scheduled",
    "confirmed",
    "pending",
    "in-progress",
    "in_progress",
    "ongoing",
  ].includes(normalized);
};

export default function VideoServicesPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const videoPermission = useObjectPermission("video service");
  const currentTab = getCurrentTab(location.pathname);
  const videoServicesBasePath = getVideoServicesBasePath(location.pathname);
  const token = getAuthToken();
  const roleName = String(
    user?.roleName ||
      user?.role ||
      user?.role_name ||
      sessionStorage.getItem("roleName") ||
      sessionStorage.getItem("role") ||
      "",
  )
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  const isVideoActionRole = ["super_admin", "clinic_admin", "doctor"].includes(
    roleName,
  );
  const canExecuteVideoActions =
    isVideoActionRole || videoPermission.canExecute;
  const canDeleteVideoActions =
    isVideoActionRole || videoPermission.canDelete;
  const activeClinicId = String(
    user?.activeClinicId ??
      user?.clinicId ??
      user?.clinic_id ??
      sessionStorage.getItem("activeClinicId") ??
      sessionStorage.getItem("clinic_id") ??
      "",
  ).trim();

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [billsByAppointment, setBillsByAppointment] = useState<Record<string, BillListItem>>({});
  const [appointmentsLoading, setAppointmentsLoading] = useState(true);
  const [billsLoading, setBillsLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [refundSaving, setRefundSaving] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [insufficientBalancePrompt, setInsufficientBalancePrompt] =
    useState<InsufficientBalancePrompt | null>(null);
  const [selectedVideoBill, setSelectedVideoBill] =
    useState<BillListItem | null>(null);
  const videoBillInvoiceRef = useRef<HTMLDivElement | null>(null);

  const videoAppointments = useMemo(() => {
    return [...appointments]
      .filter((item) => String(item.consultation_mode || "").toLowerCase() === "video")
      .sort((left, right) => {
        const leftDate = new Date(`${left.appointment_date}T${left.appointment_time || "00:00:00"}`).getTime();
        const rightDate = new Date(`${right.appointment_date}T${right.appointment_time || "00:00:00"}`).getTime();
        return rightDate - leftDate;
      });
  }, [appointments]);

  const filteredVideoAppointments = useMemo(
    () => videoAppointments.filter((item) => matchesAppointmentSearch(item, searchText)),
    [searchText, videoAppointments],
  );

  const callQueueAppointments = useMemo(
    () => filteredVideoAppointments.filter((item) => isActiveVideoQueueStatus(item.status)),
    [filteredVideoAppointments],
  );

  const consultancyAppointments = useMemo(
    () =>
      filteredVideoAppointments.filter((item) =>
        ["completed", "complete"].includes(normalizeText(item.status)),
      ),
    [filteredVideoAppointments],
  );
  const callPagination = useClientPagination(callQueueAppointments);
  const consultancyPagination = useClientPagination(consultancyAppointments);
  const billingPagination = useClientPagination(filteredVideoAppointments);

  const totalCollected = useMemo(
    () =>
      Object.values(billsByAppointment).reduce(
        (sum, bill) =>
          sum +
          (String(bill.payment_status || "").toLowerCase() === "settled"
            ? safeNumber(bill.gross_amount)
            : 0),
        0,
      ),
    [billsByAppointment],
  );

  const pendingBills = useMemo(
    () =>
      Object.values(billsByAppointment).filter(
        (bill) => String(bill.payment_status || "").toLowerCase() !== "settled",
      ).length,
    [billsByAppointment],
  );

  const totalCallsToday = useMemo(() => {
    const today = format(new Date(), "yyyy-MM-dd");
    return videoAppointments.filter((item) => item.appointment_date === today).length;
  }, [videoAppointments]);

  const waitingCalls = useMemo(
    () => videoAppointments.filter((item) => isActiveVideoQueueStatus(item.status)).length,
    [videoAppointments],
  );

  const fetchAppointments = async () => {
    if (!token) return;
    try {
      setAppointmentsLoading(true);
      const params = new URLSearchParams();
      params.append("page", "1");
      params.append("limit", "200");
      if (activeClinicId) params.append("clinic_id", activeClinicId);
      const response = await fetch(`${API_ROOT}/appointments?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result?.message || "Failed to load video appointments");
      }
      const rows = normalizeRows<Appointment>(result?.data);
      setAppointments(rows);
    } catch (error) {
      toast({
        title: "Unable to load appointments",
        description:
          error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setAppointmentsLoading(false);
    }
  };

  const fetchBills = async () => {
    if (!token) return;
    try {
      setBillsLoading(true);
      const params = new URLSearchParams();
      params.append("page", "1");
      params.append("limit", "200");
      if (activeClinicId) params.append("clinic_id", activeClinicId);
      const response = await fetch(`${API_ROOT}/video-call-billing?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result?.message || "Failed to load video call bills");
      }
      const rows = normalizeRows<BillListItem>(result?.data);
      const nextMap = rows.reduce<Record<string, BillListItem>>((acc, bill) => {
        const appointmentId = String(bill?.appointment_id || "").trim();
        if (appointmentId) {
          acc[appointmentId] = bill;
        }
        return acc;
      }, {});
      setBillsByAppointment(nextMap);
    } catch (error) {
      toast({
        title: "Unable to load video bills",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setBillsLoading(false);
    }
  };

  const refreshAll = async () => {
    await Promise.all([fetchAppointments(), fetchBills()]);
  };

  useEffect(() => {
    void refreshAll();
  }, [token, activeClinicId]);

  useEffect(() => {
    if (!filteredVideoAppointments.length) return;
  }, [filteredVideoAppointments]);

  const handleTabChange = (value: string) => {
    const nextTab = value as VideoTab;
    navigate(`${videoServicesBasePath}/${nextTab}`);
  };

  const startVideoCall = async (
    appointment: Appointment,
    allowInsufficientBalance = false,
  ) => {
    if (!canExecuteVideoActions) {
      toast({
        title: "Permission required",
        description: "You do not have execute permission for Video Service.",
        variant: "destructive",
      });
      return;
    }
    try {
      setActionLoadingId(String(appointment.id));
      const response = await fetch(`${API_ROOT}/appointments/${appointment.id}/start-call`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          allow_insufficient_balance: allowInsufficientBalance,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (
        response.status === 402 &&
        result?.code === "INSUFFICIENT_BALANCE"
      ) {
        setInsufficientBalancePrompt({
          appointment,
          walletBalance: safeNumber(result?.data?.wallet_balance),
          requiredAmount: safeNumber(result?.data?.required_amount),
        });
        return;
      }
      if (!response.ok) {
        throw new Error(result?.message || "Failed to start video call");
      }

      const videoRoomId = String(
        result?.videoRoomId || appointment.video_room_id || "",
      ).trim();

      await fetchAppointments();
      navigate(
        `/appointments/video-call/${appointment.id}${
          videoRoomId
            ? `?roomId=${encodeURIComponent(videoRoomId)}&autocall=1&caller=doctor`
            : "?autocall=1&caller=doctor"
        }`,
      );
    } catch (error) {
      toast({
        title: "Call could not start",
        description:
          error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const refundBillById = async (billId: string | number, patientName?: string) => {
    if (!canDeleteVideoActions) {
      toast({
        title: "Permission required",
        description: "You do not have delete permission for Video Service.",
        variant: "destructive",
      });
      return;
    }
    if (!billId) {
      toast({
        title: "No bill selected",
        description: "Open a settled bill before refunding it.",
        variant: "destructive",
      });
      return;
    }

    const selectedBill = Object.values(billsByAppointment).find(
      (bill) => String(bill.id) === String(billId),
    );
    const currentStatus = String(selectedBill?.payment_status || "").toLowerCase();
    if (currentStatus !== "settled" && currentStatus !== "refunded") {
      toast({
        title: "Refund not available",
        description: "Only settled consultation bills can be refunded.",
        variant: "destructive",
      });
      return;
    }

    try {
      setRefundSaving(true);
      const response = await fetch(`${API_ROOT}/video-call-billing/${billId}/refund`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result?.success) {
        throw new Error(result?.message || "Failed to refund video call bill");
      }

      toast({
        title: "Refund processed",
        description: `Wallet has been credited for ${patientName || "the patient"}.`,
      });

      await fetchBills();
      await fetchAppointments();
    } catch (error) {
      toast({
        title: "Refund failed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setRefundSaving(false);
    }
  };

  const openBillPdf = async (billId: string | number, mode: "download" | "print") => {
    if (!canExecuteVideoActions) {
      toast({
        title: "Permission required",
        description: "You do not have execute permission for Video Service.",
        variant: "destructive",
      });
      return;
    }
    if (!billId) {
      toast({
        title: "No bill selected",
        description: "Generate or open a bill before continuing.",
        variant: "destructive",
      });
      return;
    }

    let objectUrl: string | null = null;

    try {
      const response = await fetch(`${API_ROOT}/video-call-billing/${billId}/pdf`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result?.message || `Failed to ${mode} video bill`);
      }

      const blob = await response.blob();
      objectUrl = window.URL.createObjectURL(blob);
      if (mode === "download") {
        const anchor = document.createElement("a");
        anchor.href = objectUrl;
        anchor.download = `video-consultation-bill-${billId}.pdf`;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        toast({
          title: "Download started",
          description: "The video consultation bill is being downloaded.",
        });
      } else {
        const printWindow = window.open(objectUrl, "_blank", "noopener,noreferrer");
        if (printWindow) {
          printWindow.focus();
        }
        toast({
          title: "Print preview opened",
          description: "Use the browser print dialog to print the bill.",
        });
      }
    } catch (error) {
      toast({
        title: mode === "download" ? "Download failed" : "Print failed",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      if (objectUrl) {
        window.setTimeout(() => window.URL.revokeObjectURL(objectUrl as string), 2000);
      }
    }
  };

  const printVideoBillInvoice = () => {
    if (!videoBillInvoiceRef.current) return;
    const printWindow = window.open("", "_blank", "width=960,height=720");
    if (!printWindow) {
      toast({
        title: "Pop-up blocked",
        description: "Please allow pop-ups to print this bill.",
        variant: "destructive",
      });
      return;
    }

    const styles = Array.from(
      document.querySelectorAll('link[rel="stylesheet"], style'),
    )
      .map((node) => node.outerHTML)
      .join("");

    printWindow.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>Video Consultation Invoice</title>
          ${styles}
          <style>
            @page { size: A4; margin: 12mm; }
            html, body { background: #fff !important; margin: 0; }
            * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
            #video-bill-invoice { box-shadow: none !important; border: 0 !important; max-width: none !important; }
          </style>
        </head>
        <body>${videoBillInvoiceRef.current.outerHTML}</body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    window.setTimeout(() => printWindow.print(), 350);
  };

  const getClinicLogoUrl = (value?: string | null) => {
    const logo = String(value || "").trim();
    if (!logo) return "";
    if (/^(?:https?:\/\/|data:image\/|blob:)/i.test(logo)) return logo;
    return `${API_ORIGIN}/${logo.replace(/^\/+/, "")}`;
  };

  const pageIcon = tabConfig[currentTab].icon;
  const PageIcon = pageIcon;
  const selectedBillStatus = String(
    selectedVideoBill?.payment_status || "pending",
  ).toLowerCase();
  const selectedBillIsPaid = ["paid", "settled", "refunded"].includes(
    selectedBillStatus,
  );
  const selectedBillTotal = safeNumber(selectedVideoBill?.gross_amount);
  const selectedBillPaid = selectedBillIsPaid ? selectedBillTotal : 0;
  const selectedBillDue = Math.max(0, selectedBillTotal - selectedBillPaid);
  const selectedBillLogo = getClinicLogoUrl(
    selectedVideoBill?.clinic_logo_url,
  );

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-3">
              <Badge variant="secondary" className="w-fit">
                Video Workflow
              </Badge>
              <div>
                <h1 className="flex items-center gap-3 text-2xl font-bold text-foreground sm:text-3xl">
                  <PageIcon className="h-7 w-7 text-primary" />
                  Video Services
                </h1>
                <p className="mt-2 max-w-3xl text-sm text-muted-foreground sm:text-base">
                  One professional workspace for video calls, consultation history, and video billing.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <RefreshButton
                onRefresh={refreshAll}
                loading={appointmentsLoading || billsLoading}
                permissionObject="video service"
                permissionAction="view"
              />
              <Button asChild permissionObject="appointments" permissionAction="view">
                <Link to="/appointments">
                  <CalendarClock className="mr-2 h-4 w-4" />
                  Open Appointments
                </Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Today’s Video Appointments</CardDescription>
              <CardTitle className="text-2xl">{totalCallsToday}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">All video consultations scheduled for today.</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Waiting to Call</CardDescription>
              <CardTitle className="text-2xl">{waitingCalls}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">Appointments still ready for staff or doctor action.</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Video Revenue Collected</CardDescription>
              <CardTitle className="text-2xl">{formatMoney(totalCollected)}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{pendingBills} bill(s) still have pending payment.</p>
            </CardContent>
          </Card>
        </section>

        <Tabs value={currentTab} onValueChange={handleTabChange} className="space-y-4">
          <TabsList className="h-auto w-full flex-wrap justify-start gap-2 bg-transparent p-0">
            {(Object.keys(tabConfig) as VideoTab[]).map((tabKey) => {
              const tab = tabConfig[tabKey];
              const TabIcon = tab.icon;
              return (
                <TabsTrigger
                  key={tabKey}
                  value={tabKey}
                  className="rounded-xl border border-border px-4 py-2 data-[state=active]:border-primary data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                >
                  <TabIcon className="mr-2 h-4 w-4" />
                  {tab.label}
                </TabsTrigger>
              );
            })}
          </TabsList>

          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="relative max-w-xl">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search by patient name, mobile number, patient code, doctor, appointment ID, status..."
                className="pl-10"
              />
            </div>
          </div>

          <TabsContent value="calls" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Video Call Queue</CardTitle>
                <CardDescription>{tabConfig.calls.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {appointmentsLoading ? (
                  <div className="flex items-center gap-2 rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading video appointments...
                  </div>
                ) : callQueueAppointments.length === 0 ? (
                  <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
                    No active video calls in queue.
                  </div>
                ) : (
                  <>
                  <div className="overflow-x-auto rounded-2xl border border-border">
                    <table className="min-w-full border-separate border-spacing-0">
                      <thead className="bg-muted/40 text-left text-sm font-medium text-muted-foreground">
                        <tr>
                          <th className="whitespace-nowrap px-4 py-3">Patient</th>
                          <th className="whitespace-nowrap px-4 py-3">Mobile</th>
                          <th className="whitespace-nowrap px-4 py-3">Doctor</th>
                          <th className="whitespace-nowrap px-4 py-3">Date & Time</th>
                          <th className="whitespace-nowrap px-4 py-3">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {callPagination.paginatedItems.map((appointment) => (
                          <tr key={appointment.id} className="border-t border-border bg-background">
                            <td className="px-4 py-4 align-top">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-foreground">
                                  {appointment.patient_name || "Patient"}
                                </span>
                                <Badge variant={getStatusTone(appointment.status)}>
                                  {appointment.status || "scheduled"}
                                </Badge>
                              </div>
                              <p className="mt-1 text-sm text-muted-foreground">
                                {appointment.reason || "Video consultation"}
                              </p>
                            </td>
                            <td className="px-4 py-4 align-top text-sm text-muted-foreground">
                              {appointment.patient_phone || "-"}
                            </td>
                            <td className="px-4 py-4 align-top text-sm text-muted-foreground">
                              Dr. {appointment.doctor_name || "-"}
                            </td>
                            <td className="px-4 py-4 align-top text-sm text-muted-foreground">
                              {formatDateTime(appointment)}
                            </td>
                            <td className="px-4 py-4 align-top">
                              <Button
                                permissionObject="video service"
                                permissionAction="execute"
                                permissionIgnore={isVideoActionRole}
                                onClick={() => void startVideoCall(appointment)}
                                disabled={actionLoadingId === String(appointment.id)}
                                className="sm:min-w-32"
                              >
                                {actionLoadingId === String(appointment.id) ? (
                                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                  <PhoneCall className="mr-2 h-4 w-4" />
                                )}
                                Start Call
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <ListPagination
                    currentPage={callPagination.currentPage}
                    itemLabel="calls"
                    onPageChange={callPagination.setCurrentPage}
                    onPageSizeChange={callPagination.setPageSize}
                    pageSize={callPagination.pageSize}
                    totalItems={callQueueAppointments.length}
                  />
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="consultancy" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Consultancy History</CardTitle>
                <CardDescription>{tabConfig.consultancy.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {appointmentsLoading ? (
                  <div className="flex items-center gap-2 rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading consultation history...
                  </div>
                ) : consultancyAppointments.length === 0 ? (
                  <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
                    No video consultation history found.
                  </div>
                ) : (
                  <>
                  <div className="overflow-x-auto rounded-2xl border border-border">
                    <table className="min-w-full border-separate border-spacing-0">
                      <thead className="bg-muted/40 text-left text-sm font-medium text-muted-foreground">
                        <tr>
                          <th className="whitespace-nowrap px-4 py-3">Patient</th>
                          <th className="whitespace-nowrap px-4 py-3">Doctor</th>
                          <th className="whitespace-nowrap px-4 py-3">Date & Time</th>
                          <th className="whitespace-nowrap px-4 py-3">Duration</th>
                          <th className="whitespace-nowrap px-4 py-3">Prescription</th>
                          <th className="whitespace-nowrap px-4 py-3">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {consultancyPagination.paginatedItems.map((appointment) => {
                          const linkedBill = billsByAppointment[String(appointment.id)] || null;
                          const canRefund = String(linkedBill?.payment_status || "").toLowerCase() === "settled";

                          return (
                          <tr key={appointment.id} className="border-t border-border bg-background">
                            <td className="px-4 py-4 align-top">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-foreground">
                                  {appointment.patient_name || "Patient"}
                                </span>
                                <Badge variant={getStatusTone(appointment.status)}>
                                  {appointment.status || "completed"}
                                </Badge>
                                <Badge variant="outline">#{appointment.id}</Badge>
                              </div>
                              <p className="mt-1 text-sm text-muted-foreground">
                                {appointment.reason || "No consultation note available."}
                              </p>
                            </td>
                            <td className="px-4 py-4 align-top text-sm text-muted-foreground">
                              Dr. {appointment.doctor_name || "-"}
                              <div>{appointment.specialization || "-"}</div>
                            </td>
                            <td className="px-4 py-4 align-top text-sm text-muted-foreground">
                              {formatDateTime(appointment)}
                            </td>
                            <td className="px-4 py-4 align-top text-sm text-muted-foreground">
                              {appointment.duration_minutes || 0} min
                            </td>
                            <td className="px-4 py-4 align-top text-sm text-muted-foreground">
                              {appointment.prescription_id || "-"}
                            </td>
                            <td className="px-4 py-4 align-top">
                              <div className="flex flex-wrap items-center gap-2">
                                {linkedBill?.id && (
                                  <>
                                     <Button
                                       permissionObject="video service"
                                       permissionAction="execute"
                                       permissionIgnore={isVideoActionRole}
                                       variant="outline"
                                      size="icon"
                                      className="h-9 w-9"
                                      onClick={() => void openBillPdf(linkedBill.id, "print")}
                                      title="Print bill"
                                    >
                                      <Printer className="h-4 w-4" />
                                    </Button>
                                     <Button
                                       permissionObject="video service"
                                       permissionAction="execute"
                                       permissionIgnore={isVideoActionRole}
                                       variant="outline"
                                      size="icon"
                                      className="h-9 w-9"
                                      onClick={() => void openBillPdf(linkedBill.id, "download")}
                                      title="Download PDF"
                                    >
                                      <Download className="h-4 w-4" />
                                    </Button>
                                  </>
                                )}
                                {linkedBill?.id && isVideoActionRole && (
                                   <Button
                                     permissionObject="video service"
                                     permissionAction="delete"
                                     permissionIgnore={isVideoActionRole}
                                     variant="outline"
                                    size="icon"
                                    className="h-9 w-9"
                                    onClick={() =>
                                      void refundBillById(
                                        linkedBill.id,
                                        appointment.patient_name || "the patient",
                                      )
                                    }
                                    disabled={!canRefund}
                                    title="Refund patient"
                                  >
                                    <RotateCcw className="h-4 w-4" />
                                  </Button>
                                )}
                                <Button
                                  permissionObject="video service"
                                  permissionAction="execute"
                                  permissionIgnore={isVideoActionRole}
                                  onClick={() => void startVideoCall(appointment)}
                                  disabled={actionLoadingId === String(appointment.id)}
                                >
                                  {actionLoadingId === String(appointment.id) ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                  ) : (
                                    <PhoneCall className="mr-2 h-4 w-4" />
                                  )}
                                  Call
                                </Button>
                              </div>
                            </td>
                          </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <ListPagination
                    currentPage={consultancyPagination.currentPage}
                    itemLabel="consultations"
                    onPageChange={consultancyPagination.setCurrentPage}
                    onPageSizeChange={consultancyPagination.setPageSize}
                    pageSize={consultancyPagination.pageSize}
                    totalItems={consultancyAppointments.length}
                  />
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="billing" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Video Bill Appointments</CardTitle>
                <CardDescription>Select a consultation and open the bill form below.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {appointmentsLoading || billsLoading ? (
                  <div className="flex items-center gap-2 rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading billing records...
                  </div>
                ) : filteredVideoAppointments.length === 0 ? (
                  <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
                    No video consultations available for billing.
                  </div>
                ) : (
                  <>
                  <div className="overflow-x-auto rounded-2xl border border-border">
                    <table className="min-w-full border-separate border-spacing-0">
                      <thead className="bg-muted/40 text-left text-sm font-medium text-muted-foreground">
                        <tr>
                          <th className="whitespace-nowrap px-4 py-3">Patient</th>
                          <th className="whitespace-nowrap px-4 py-3">Doctor</th>
                          <th className="whitespace-nowrap px-4 py-3">Date & Time</th>
                          <th className="whitespace-nowrap px-4 py-3">Total</th>
                          <th className="whitespace-nowrap px-4 py-3">Due</th>
                          <th className="whitespace-nowrap px-4 py-3">Status</th>
                          <th className="whitespace-nowrap px-4 py-3">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {billingPagination.paginatedItems.map((appointment) => {
                          const linkedBill = billsByAppointment[String(appointment.id)];
                          const totalAmount = safeNumber(linkedBill?.gross_amount);
                          const dueAmount =
                            String(linkedBill?.payment_status || "").toLowerCase() === "settled"
                              ? 0
                              : totalAmount;
                          const currentStatus = linkedBill?.payment_status || "No Bill";

                          return (
                            <tr key={appointment.id} className="border-t border-border bg-background">
                              <td className="px-4 py-4 align-top">
                                <div className="font-semibold text-foreground">
                                  {appointment.patient_name || "Patient"}
                                </div>
                                <div className="text-sm text-muted-foreground">#{appointment.id}</div>
                              </td>
                              <td className="px-4 py-4 align-top text-sm text-muted-foreground">
                                <div>Dr. {appointment.doctor_name || "-"}</div>
                                <div>{appointment.specialization || "-"}</div>
                              </td>
                              <td className="px-4 py-4 align-top text-sm text-muted-foreground">
                                <div>{formatDateTime(appointment)}</div>
                                <div>{appointment.patient_phone || "-"}</div>
                              </td>
                              <td className="px-4 py-4 align-top text-sm text-foreground">
                                {formatMoney(totalAmount)}
                              </td>
                              <td className="px-4 py-4 align-top text-sm text-muted-foreground">
                                {formatMoney(dueAmount)}
                              </td>
                              <td className="px-4 py-4 align-top">
                                <Badge variant={linkedBill ? getStatusTone(linkedBill.payment_status) : "outline"}>
                                  {currentStatus}
                                </Badge>
                              </td>
                              <td className="px-4 py-4 align-top">
                                <div className="flex flex-wrap items-center gap-2">
                                  {linkedBill?.id && (
                                    <Button
                                      permissionObject="video service"
                                      permissionAction="view"
                                      permissionIgnore={isVideoActionRole}
                                      variant="outline"
                                      size="sm"
                                      onClick={() => setSelectedVideoBill(linkedBill)}
                                      title="View video bill"
                                    >
                                      <Eye className="mr-2 h-4 w-4" />
                                      View
                                    </Button>
                                  )}
                                  {linkedBill?.id && isVideoActionRole && (
                                    <Button
                                      permissionObject="video service"
                                      permissionAction="delete"
                                      permissionIgnore={isVideoActionRole}
                                      variant="outline"
                                      size="icon"
                                      className="h-9 w-9"
                                      onClick={() =>
                                        void refundBillById(
                                          linkedBill.id,
                                          appointment.patient_name || "the patient",
                                        )
                                      }
                                      disabled={String(linkedBill.payment_status || "").toLowerCase() !== "settled"}
                                      title="Refund patient"
                                    >
                                      <RotateCcw className="h-4 w-4" />
                                    </Button>
                                  )}
                                  <Button
                                    permissionObject="video service"
                                    permissionAction="execute"
                                    permissionIgnore={isVideoActionRole}
                                    onClick={() => void startVideoCall(appointment)}
                                    disabled={actionLoadingId === String(appointment.id)}
                                  >
                                    {actionLoadingId === String(appointment.id) ? (
                                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    ) : (
                                      <PhoneCall className="mr-2 h-4 w-4" />
                                    )}
                                    Call
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <ListPagination
                    currentPage={billingPagination.currentPage}
                    itemLabel="appointments"
                    onPageChange={billingPagination.setCurrentPage}
                    onPageSizeChange={billingPagination.setPageSize}
                    pageSize={billingPagination.pageSize}
                    totalItems={filteredVideoAppointments.length}
                  />
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Dialog
          open={Boolean(selectedVideoBill)}
          onOpenChange={(open) => {
            if (!open) setSelectedVideoBill(null);
          }}
        >
          <DialogContent className="flex h-[calc(100dvh-1.5rem)] w-[calc(100vw-1.5rem)] max-w-none flex-col gap-0 overflow-hidden rounded-md border border-slate-200 border-t-4 border-t-teal-500 p-0 shadow-2xl sm:h-auto sm:max-h-[94dvh] sm:w-[calc(100vw-2rem)] sm:max-w-5xl">
            <DialogHeader className="shrink-0 border-b bg-white px-5 py-4 pr-12 text-left sm:px-6">
              <DialogTitle className="flex items-center gap-2 text-xl">
                <Receipt className="h-5 w-5 text-teal-600" />
                Video Consultation Invoice
              </DialogTitle>
              <DialogDescription>
                VCB-
                {String(selectedVideoBill?.id || "").padStart(5, "0")}
                {" · "}Appointment #{selectedVideoBill?.appointment_id || "-"}
              </DialogDescription>
            </DialogHeader>

            {selectedVideoBill && (
              <div className="min-h-0 flex-1 overflow-y-auto bg-slate-100 p-3 sm:p-6">
                <div
                  ref={videoBillInvoiceRef}
                  id="video-bill-invoice"
                  className="mx-auto min-h-[720px] w-full max-w-[860px] overflow-hidden border border-slate-200 bg-white text-slate-800 shadow-sm max-sm:min-h-0"
                >
                  <header className="border-b-2 border-teal-600 px-5 py-6 sm:px-8">
                    <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                      <div className="min-w-0">
                        <div className="flex items-center gap-3">
                          {selectedBillLogo && (
                            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden bg-white">
                              <img
                                src={selectedBillLogo}
                                alt={`${selectedVideoBill.clinic_name || "Clinic"} logo`}
                                className="h-full w-full object-contain"
                                onError={(event) => {
                                  event.currentTarget.parentElement?.remove();
                                }}
                              />
                            </div>
                          )}
                          <div className="min-w-0">
                            <h2 className="break-words text-lg font-bold text-slate-950 sm:text-2xl">
                              {selectedVideoBill.clinic_name || "Clinic"}
                            </h2>
                            <p className="text-xs font-semibold uppercase text-teal-700">
                              Video Consultation Services
                            </p>
                          </div>
                        </div>
                        <div className="mt-3 space-y-0.5 text-xs leading-5 text-slate-600">
                          <p>
                            {[
                              selectedVideoBill.clinic_address,
                              selectedVideoBill.clinic_city,
                              selectedVideoBill.clinic_state,
                              selectedVideoBill.clinic_postal_code,
                            ]
                              .filter(Boolean)
                              .join(", ") || "Clinic address"}
                          </p>
                          <p>
                            {[
                              selectedVideoBill.clinic_phone,
                              selectedVideoBill.clinic_email,
                            ]
                              .filter(Boolean)
                              .join(" | ") || "Clinic contact information"}
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 sm:text-right">
                        <p className="text-xs font-bold uppercase text-teal-700">
                          Video Consultation Invoice
                        </p>
                        <p className="mt-1 text-lg font-bold text-slate-950">
                          VCB-{String(selectedVideoBill.id).padStart(5, "0")}
                        </p>
                        <p className="mt-1 text-sm text-slate-600">
                          Issued {formatBillDate(selectedVideoBill.created_at)}
                        </p>
                      </div>
                    </div>
                  </header>

                  <main className="space-y-6 px-5 py-6 sm:px-8">
                    <section className="grid gap-5 border-b border-slate-200 pb-6 sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-bold uppercase text-slate-500">
                          Bill To
                        </p>
                        <p className="mt-2 text-base font-bold text-slate-950">
                          {selectedVideoBill.patient_name || "Patient"}
                        </p>
                        <div className="mt-1 space-y-0.5 text-sm text-slate-600">
                          <p>Phone: {selectedVideoBill.patient_phone || "-"}</p>
                          {selectedVideoBill.patient_code && (
                            <p>Patient ID: {selectedVideoBill.patient_code}</p>
                          )}
                        </div>
                      </div>
                      <div className="sm:text-right">
                        <p className="text-xs font-bold uppercase text-slate-500">
                          Doctor & Appointment
                        </p>
                        <p className="mt-2 text-base font-bold text-slate-950">
                          {formatDoctorName(selectedVideoBill.doctor_name)}
                        </p>
                        <div className="mt-1 space-y-0.5 text-sm text-slate-600">
                          {selectedVideoBill.specialization && (
                            <p>{selectedVideoBill.specialization}</p>
                          )}
                          <p>
                            Appointment:{" "}
                            {formatBillDate(selectedVideoBill.appointment_date)}
                            {selectedVideoBill.appointment_time
                              ? `, ${String(selectedVideoBill.appointment_time).slice(0, 5)}`
                              : ""}
                          </p>
                        </div>
                      </div>
                    </section>

                    <section className="flex flex-col gap-2 rounded-md border border-teal-200 bg-teal-50 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-slate-700">
                        Payment Source:{" "}
                        <span className="font-semibold capitalize text-slate-950">
                          {selectedVideoBill.payment_source || "Wallet"}
                        </span>
                      </p>
                      <Badge
                        variant={getStatusTone(selectedBillStatus)}
                        className="w-fit capitalize"
                      >
                        {selectedBillStatus.replace(/_/g, " ")}
                      </Badge>
                    </section>

                    <section>
                      <p className="mb-3 text-xs font-bold uppercase text-slate-500">
                        Consultation & Service Items
                      </p>
                      <div className="overflow-x-auto border border-slate-200">
                        <table className="w-full min-w-[600px] border-collapse text-sm">
                          <thead>
                            <tr className="bg-slate-900 text-white">
                              <th className="w-12 px-3 py-3 text-center">#</th>
                              <th className="px-3 py-3 text-left">Item</th>
                              <th className="px-3 py-3 text-right">Duration</th>
                              <th className="px-3 py-3 text-right">Rate</th>
                              <th className="px-3 py-3 text-right">Total</th>
                            </tr>
                          </thead>
                          <tbody>
                            <tr>
                              <td className="px-3 py-3 text-center text-slate-500">
                                1
                              </td>
                              <td className="px-3 py-3 font-semibold text-slate-900">
                                Video consultation with{" "}
                                {formatDoctorName(selectedVideoBill.doctor_name)}
                              </td>
                              <td className="px-3 py-3 text-right">
                                {safeNumber(
                                  selectedVideoBill.total_minutes ||
                                    selectedVideoBill.duration_minutes,
                                )}{" "}
                                min
                              </td>
                              <td className="px-3 py-3 text-right">
                                {formatMoney(
                                  safeNumber(selectedVideoBill.rate_per_minute),
                                )}
                              </td>
                              <td className="px-3 py-3 text-right font-semibold">
                                {formatMoney(selectedBillTotal)}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </section>

                    <section className="grid gap-5 border-t border-slate-200 pt-6 sm:grid-cols-[1fr_300px]">
                      <div className="text-sm text-slate-600">
                        <p className="text-xs font-bold uppercase text-slate-500">
                          Notes
                        </p>
                        <p className="mt-2 leading-6">
                          Video consultation charge for appointment #
                          {selectedVideoBill.appointment_id || "-"}.
                        </p>
                      </div>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between text-slate-600">
                          <span>Subtotal</span>
                          <span>{formatMoney(selectedBillTotal)}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>Discount</span>
                          <span>-{formatMoney(0)}</span>
                        </div>
                        <div className="flex justify-between text-slate-600">
                          <span>Tax</span>
                          <span>+{formatMoney(0)}</span>
                        </div>
                        <div className="flex justify-between border-y border-slate-300 py-3 text-base font-bold text-slate-950">
                          <span>Total</span>
                          <span>{formatMoney(selectedBillTotal)}</span>
                        </div>
                        <div className="flex justify-between text-emerald-700">
                          <span>Amount Paid</span>
                          <span className="font-semibold">
                            {formatMoney(selectedBillPaid)}
                          </span>
                        </div>
                        <div className="flex justify-between font-bold text-rose-700">
                          <span>Balance Due</span>
                          <span>{formatMoney(selectedBillDue)}</span>
                        </div>
                      </div>
                    </section>
                  </main>

                  <footer className="border-t border-slate-200 bg-slate-50 px-5 py-4 text-center text-xs text-slate-500 sm:px-8">
                    This is a system-generated video consultation invoice.
                    Thank you for using our service.
                  </footer>
                </div>
              </div>
            )}

            <DialogFooter className="shrink-0 gap-2 border-t bg-white px-5 py-4 sm:px-6">
              <Button
                permissionIgnore
                variant="outline"
                onClick={() => setSelectedVideoBill(null)}
              >
                Close
              </Button>
              <Button
                permissionObject="video service"
                permissionAction="execute"
                permissionIgnore={isVideoActionRole}
                variant="outline"
                disabled={!selectedVideoBill?.id}
                onClick={printVideoBillInvoice}
              >
                <Printer className="mr-2 h-4 w-4" />
                Print Bill
              </Button>
              <Button
                permissionObject="video service"
                permissionAction="execute"
                permissionIgnore={isVideoActionRole}
                disabled={!selectedVideoBill?.id}
                onClick={() =>
                  selectedVideoBill?.id &&
                  void openBillPdf(selectedVideoBill.id, "download")
                }
              >
                <Download className="mr-2 h-4 w-4" />
                Download PDF
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <AlertDialog
          open={Boolean(insufficientBalancePrompt)}
          onOpenChange={(open) => {
            if (!open && !actionLoadingId) {
              setInsufficientBalancePrompt(null);
            }
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Insufficient patient balance</AlertDialogTitle>
              <AlertDialogDescription className="space-y-2">
                <span className="block">
                  {insufficientBalancePrompt?.appointment.patient_name ||
                    "This patient"}{" "}
                  has insufficient wallet balance.
                </span>
                <span className="block">
                  Available:{" "}
                  {formatMoney(
                    insufficientBalancePrompt?.walletBalance || 0,
                  )}{" "}
                  · Required:{" "}
                  {formatMoney(
                    insufficientBalancePrompt?.requiredAmount || 0,
                  )}
                </span>
                <span className="block font-medium text-foreground">
                  Do you want to start the call anyway?
                </span>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel
                disabled={Boolean(actionLoadingId)}
                onClick={() => setInsufficientBalancePrompt(null)}
              >
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                disabled={Boolean(actionLoadingId)}
                onClick={(event) => {
                  event.preventDefault();
                  const prompt = insufficientBalancePrompt;
                  if (!prompt) return;
                  void startVideoCall(prompt.appointment, true).then(() => {
                    setInsufficientBalancePrompt(null);
                  });
                }}
              >
                {actionLoadingId ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                Start Anyway
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </DashboardLayout>
  );
}

