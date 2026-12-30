import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  CalendarCheck2,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Loader2,
  LogIn,
  LogOut,
  Plus,
  Search,
  ShieldOff,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { DoctorScheduleCard } from "@/components/doctors/DoctorScheduleCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { ListPagination } from "@/components/ui/list-pagination";
import { DEFAULT_PAGE_SIZE } from "@/config/pagination";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/contexts/AuthContext";
import { useObjectPermission } from "@/features/permissions/useObjectPermission";
import {
  doctorScheduleService,
  type AttendanceRecord,
  type AttendanceResponse,
  type DoctorLeaveItem,
  type LeaveType,
} from "@/services/api/doctorScheduleService";

const STATUS_BADGE: Record<string, string> = {
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  approved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  rejected: "border-red-200 bg-red-50 text-red-700",
  cancelled: "border-slate-200 bg-slate-100 text-slate-600",
};

const ATT_STATUS_STYLE: Record<string, { badge: string; dot: string }> = {
  present: { badge: "border-emerald-200 bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
  on_leave: { badge: "border-sky-200 bg-sky-50 text-sky-700", dot: "bg-sky-500" },
  half_day: { badge: "border-amber-200 bg-amber-50 text-amber-700", dot: "bg-amber-500" },
  late: { badge: "border-orange-200 bg-orange-50 text-orange-700", dot: "bg-orange-500" },
  absent: { badge: "border-rose-200 bg-rose-50 text-rose-700", dot: "bg-rose-500" },
  holiday: { badge: "border-violet-200 bg-violet-50 text-violet-700", dot: "bg-violet-500" },
};

const getInitials = (name?: string) =>
  String(name || "S")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");

const formatNiceDate = (ds: string) => {
  const dt = new Date(`${ds}T00:00:00`);
  return Number.isNaN(dt.getTime()) ? ds : format(dt, "EEE, dd MMM yyyy");
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const prettyRole = (r?: string) =>
  String(r || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

export default function StaffLeaveApprovalsPage() {
  const { user, activeClinicId, role } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlTab = searchParams.get("tab");
  const validTabs = new Set(["calendar", "leaves", "attendance", "shifts"]);
  const activeTab = urlTab && validTabs.has(urlTab) ? urlTab : "calendar";
  const handleTabChange = (val: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", val);
    setSearchParams(next, { replace: true });
  };
  const normalizedRole = String(role || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  const isSuperAdmin = normalizedRole === "super_admin";
  const isAdmin = isSuperAdmin || normalizedRole === "clinic_admin" || normalizedRole === "hospital_admin";
  const perm = useObjectPermission("leaves_attendance");
  const canViewLeaves = isSuperAdmin || perm.canView;
  const canAddLeaves = isSuperAdmin || perm.canAdd;
  const canApproveLeaves = isAdmin && (isSuperAdmin || perm.canEdit || perm.canExecute);
  const isDoctor =
    normalizedRole === "doctor" ||
    Number((user as { is_doctor?: number | boolean } | null)?.is_doctor || 0) === 1;
  const selfStaffId = Number(
    (user as { id?: number | string; userId?: number | string; user_id?: number | string } | null)?.id ??
      (user as { userId?: number | string } | null)?.userId ??
      (user as { user_id?: number | string } | null)?.user_id ??
      sessionStorage.getItem("user_id") ??
      0,
  );

  const [loading, setLoading] = useState(true);
  const [leaves, setLeaves] = useState<DoctorLeaveItem[]>([]);
  const [allLeaves, setAllLeaves] = useState<DoctorLeaveItem[]>([]);
  const [attendanceRows, setAttendanceRows] = useState<AttendanceRecord[]>([]);
  const [myAttendance, setMyAttendance] = useState<AttendanceResponse | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [leaveSearch, setLeaveSearch] = useState("");
  const [leavePage, setLeavePage] = useState(1);
  const [leavePageSize, setLeavePageSize] = useState(DEFAULT_PAGE_SIZE);
  const [attStatusFilter, setAttStatusFilter] = useState("all");
  const [attSearch, setAttSearch] = useState("");
  const [attPage, setAttPage] = useState(1);
  const [attPageSize, setAttPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [checking, setChecking] = useState(false);

  // Calendar state
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
  const [selectedDay, setSelectedDay] = useState<Date>(new Date());

  // Apply leave dialog state
  const [applyOpen, setApplyOpen] = useState(false);
  const [applying, setApplying] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    leave_type: "casual" as LeaveType,
    from_date: format(new Date(), "yyyy-MM-dd"),
    to_date: format(new Date(), "yyyy-MM-dd"),
    is_half_day: false,
    start_time: "09:00",
    end_time: "13:00",
    reason: "",
  });

  // Reject reason modal state
  const [rejectTarget, setRejectTarget] = useState<DoctorLeaveItem | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [deciding, setDeciding] = useState(false);

  const monthKey = format(currentMonth, "yyyy-MM");

  const load = useCallback(async () => {
    if (!canViewLeaves) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const clinicParam = isSuperAdmin ? null : activeClinicId;
      const [lv, fullLv, att, selfAtt] = await Promise.all([
        doctorScheduleService.listLeaves({ clinicId: clinicParam, status: statusFilter }),
        doctorScheduleService.listLeaves({ clinicId: clinicParam }),
        doctorScheduleService.getAttendance({ clinicId: clinicParam, month: monthKey, all: isAdmin }),
        doctorScheduleService.getAttendance({ clinicId: clinicParam, month: monthKey, staffId: selfStaffId || null }).catch(() => null),
      ]);
      setLeaves(lv);
      setAllLeaves(fullLv);
      setAttendanceRows(att.records || []);
      setMyAttendance(selfAtt);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load leaves & attendance");
    } finally {
      setLoading(false);
    }
  }, [activeClinicId, canViewLeaves, isAdmin, isSuperAdmin, monthKey, selfStaffId, statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCheckIn = async () => {
    try {
      setChecking(true);
      await doctorScheduleService.checkIn(activeClinicId);
      toast.success("Checked in for today");
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Check-in failed");
    } finally {
      setChecking(false);
    }
  };

  const handleCheckOut = async () => {
    try {
      setChecking(true);
      await doctorScheduleService.checkOut(activeClinicId);
      toast.success("Checked out for today");
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Check-out failed");
    } finally {
      setChecking(false);
    }
  };

  const handleApplyMyLeave = async () => {
    if (!selfStaffId || !leaveForm.from_date) {
      toast.error("Please select a valid date");
      return;
    }
    try {
      setApplying(true);
      const res = await doctorScheduleService.applyLeave(selfStaffId, {
        clinic_id: activeClinicId,
        leave_type: leaveForm.leave_type,
        from_date: leaveForm.from_date,
        to_date: leaveForm.is_half_day ? leaveForm.from_date : leaveForm.to_date || leaveForm.from_date,
        is_half_day: leaveForm.is_half_day,
        start_time: leaveForm.is_half_day ? leaveForm.start_time : null,
        end_time: leaveForm.is_half_day ? leaveForm.end_time : null,
        reason: leaveForm.reason.trim() || null,
      });
      toast.success(
        res.status === "approved"
          ? `Leave saved & approved (${res.total_days}d)`
          : "Leave request sent to Admin for approval",
      );
      if (res.booked_appointments_count > 0) {
        toast.warning(`${res.booked_appointments_count} appointment(s) already booked on these date(s)!`);
      }
      setApplyOpen(false);
      setLeaveForm((s) => ({ ...s, reason: "", is_half_day: false }));
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to apply leave");
    } finally {
      setApplying(false);
    }
  };

  const handleDecision = async (
    leaveId: number,
    decision: "approve" | "reject",
    reason?: string,
  ) => {
    try {
      setDeciding(true);
      await doctorScheduleService.decideLeave(leaveId, {
        decision,
        rejection_reason: reason?.trim() || undefined,
      });
      toast.success(
        decision === "approve"
          ? "Leave approved & attendance synced"
          : "Leave rejected",
      );
      setRejectTarget(null);
      setRejectReason("");
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update leave");
    } finally {
      setDeciding(false);
    }
  };

  const pendingCount = allLeaves.filter((l) => l.status === "pending").length;
  const approvedCount = allLeaves.filter((l) => l.status === "approved").length;
  const presentTodayCount = attendanceRows.filter(
    (r) => r.attendance_date === format(new Date(), "yyyy-MM-dd") && r.status === "present",
  ).length;

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 0 });
    const end = endOfWeek(endOfMonth(currentMonth), { weekStartsOn: 0 });
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  const getDayEvents = useCallback(
    (day: Date) => {
      const ds = format(day, "yyyy-MM-dd");
      const dayLeaves = allLeaves.filter(
        (lv) => lv.status !== "cancelled" && ds >= lv.from_date && ds <= lv.to_date,
      );
      const dayAtt = attendanceRows.filter((r) => r.attendance_date === ds);
      return { dayLeaves, dayAtt };
    },
    [allLeaves, attendanceRows],
  );

  const selectedDayEvents = useMemo(
    () => getDayEvents(selectedDay),
    [getDayEvents, selectedDay],
  );

  const filteredLeaves = useMemo(() => {
    const q = leaveSearch.trim().toLowerCase();
    if (!q) return leaves;
    return leaves.filter((lv) =>
      `${lv.doctor_name || ""} ${lv.staff_role || ""} ${lv.leave_type || ""} ${lv.reason || ""}`
        .toLowerCase()
        .includes(q),
    );
  }, [leaveSearch, leaves]);
  const pagedLeaves = useMemo(
    () => filteredLeaves.slice((leavePage - 1) * leavePageSize, leavePage * leavePageSize),
    [filteredLeaves, leavePage, leavePageSize],
  );

  const filteredAttendance = useMemo(() => {
    const q = attSearch.trim().toLowerCase();
    return attendanceRows.filter((row) => {
      if (attStatusFilter !== "all" && row.status !== attStatusFilter) return false;
      if (q) {
        return `${row.staff_name || ""} ${row.staff_role || ""} ${row.attendance_date || ""} ${row.notes || ""}`
          .toLowerCase()
          .includes(q);
      }
      return true;
    });
  }, [attSearch, attStatusFilter, attendanceRows]);
  const pagedAttendance = useMemo(
    () => filteredAttendance.slice((attPage - 1) * attPageSize, attPage * attPageSize),
    [attPage, attPageSize, filteredAttendance],
  );

  if (!canViewLeaves) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[60vh] items-center justify-center p-6">
          <Card className="w-full max-w-md border-slate-200 text-center">
            <CardContent className="space-y-3 py-10">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                <ShieldOff className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900">Leaves &amp; Attendance Disabled</h2>
              <p className="text-sm text-muted-foreground">
                This module is turned off for your facility plan or role permissions.
              </p>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-5">
        {/* Header + Self Check-In / Apply Leave Actions */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
              <CalendarCheck2 className="h-6 w-6 text-teal-600" />
              Leaves &amp; Attendance
            </h1>
            <p className="text-sm text-muted-foreground">
              {isAdmin
                ? "Manage your own and all staff availability, leave approvals & attendance."
                : "Mark your attendance, apply for leave & view your schedule."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!isSuperAdmin && canAddLeaves && (
              <>
                {!myAttendance?.today?.check_in_at ? (
                  <Button
                    type="button"
                    size="sm"
                    disabled={checking}
                    onClick={() => void handleCheckIn()}
                    className="h-9 gap-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700"
                  >
                    <LogIn className="h-4 w-4" />
                    Check In
                  </Button>
                ) : !myAttendance?.today?.check_out_at ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={checking}
                    onClick={() => void handleCheckOut()}
                    className="h-9 gap-1.5 rounded-xl border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                  >
                    <LogOut className="h-4 w-4" />
                    Check Out
                  </Button>
                ) : (
                  <Badge className="h-9 rounded-xl bg-emerald-100 px-3 text-xs text-emerald-800 hover:bg-emerald-100">
                    ✓ Checked out today
                  </Badge>
                )}
              </>
            )}
            {canAddLeaves ? (
              <Button
                type="button"
                size="sm"
                onClick={() => setApplyOpen(true)}
                className="h-9 gap-1.5 rounded-xl bg-teal-600 text-white hover:bg-teal-700"
              >
                <Plus className="h-4 w-4" />
                Apply Leave
              </Button>
            ) : null}
          </div>
        </div>

        {/* Modern KPI Strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3">
            <p className="text-[11px] font-medium uppercase text-amber-700">Pending Leaves</p>
            <p className="mt-0.5 text-2xl font-bold text-amber-900">{pendingCount}</p>
          </div>
          <div className="rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-3">
            <p className="text-[11px] font-medium uppercase text-sky-700">Approved Leaves</p>
            <p className="mt-0.5 text-2xl font-bold text-sky-900">{approvedCount}</p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
            <p className="text-[11px] font-medium uppercase text-emerald-700">
              {isAdmin ? "Present Today" : "My Present"}
            </p>
            <p className="mt-0.5 text-2xl font-bold text-emerald-900">
              {isAdmin ? presentTodayCount : myAttendance?.summary.present ?? 0}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
            <p className="text-[11px] font-medium uppercase text-slate-500">My Hours ({monthKey})</p>
            <p className="mt-0.5 text-2xl font-bold text-slate-900">
              {myAttendance?.summary.total_hours ?? 0}h
            </p>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-4">
          <TabsList className="h-auto flex-wrap bg-slate-100 p-1">
            <TabsTrigger value="calendar" className="gap-1.5">
              <CalendarIcon className="h-3.5 w-3.5" />
              Calendar View
            </TabsTrigger>
            <TabsTrigger value="leaves" className="gap-1.5">
              Leave Requests
              {pendingCount > 0 && (
                <Badge className="ml-1 bg-amber-500 px-1.5 text-[10px] text-white">
                  {pendingCount}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="attendance" className="gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              Attendance Log
            </TabsTrigger>
            {isDoctor && selfStaffId > 0 && (
              <TabsTrigger value="shifts" className="gap-1.5">
                My Shifts
              </TabsTrigger>
            )}
          </TabsList>

          {/* --- TAB 1: CALENDAR VIEW --- */}
          <TabsContent value="calendar" className="mt-0">
            <div className="grid gap-4 lg:grid-cols-12">
              <Card className="lg:col-span-8">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                  <div className="flex items-center gap-2">
                    <Button type="button" variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentMonth((m) => subMonths(m, 1))}>
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <h2 className="min-w-[140px] text-center text-base font-bold text-slate-900">
                      {format(currentMonth, "MMMM yyyy")}
                    </h2>
                    <Button type="button" variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => setCurrentMonth((m) => addMonths(m, 1))}>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                  <Button type="button" variant="outline" size="sm" className="h-8 rounded-lg text-xs" onClick={() => { const n = new Date(); setCurrentMonth(n); setSelectedDay(n); }}>
                    Today
                  </Button>
                </CardHeader>
                <CardContent className="p-3 pt-0 sm:p-5 sm:pt-0">
                  <div className="grid grid-cols-7 gap-1 pb-2 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    {WEEKDAYS.map((wd) => <div key={wd}>{wd}</div>)}
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {calendarDays.map((day) => {
                      const inMonth = isSameMonth(day, currentMonth);
                      const selected = isSameDay(day, selectedDay);
                      const today = isToday(day);
                      const { dayLeaves, dayAtt } = getDayEvents(day);
                      const hasPending = dayLeaves.some((l) => l.status === "pending");
                      const hasApproved = dayLeaves.some((l) => l.status === "approved");
                      const hasPresent = dayAtt.some((a) => a.status === "present");

                      return (
                        <button
                          key={day.toISOString()}
                          type="button"
                          onClick={() => setSelectedDay(day)}
                          className={`flex min-h-[72px] flex-col rounded-xl border p-1.5 text-left transition sm:min-h-[84px] sm:p-2 ${
                            selected
                              ? "border-teal-600 bg-teal-50/70 ring-2 ring-teal-500/20"
                              : inMonth
                                ? "border-slate-200/80 bg-white hover:border-teal-300 hover:bg-slate-50"
                                : "border-transparent bg-slate-50/40 opacity-45"
                          }`}
                        >
                          <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${today ? "bg-teal-600 text-white" : selected ? "text-teal-800" : "text-slate-700"}`}>
                            {format(day, "d")}
                          </span>
                          <div className="mt-auto space-y-0.5 pt-1">
                            {hasPending && (
                              <div className="truncate rounded bg-amber-100 px-1 py-0.5 text-[10px] font-medium text-amber-800">
                                {dayLeaves.filter((l) => l.status === "pending").length} Pending
                              </div>
                            )}
                            {hasApproved && (
                              <div className="truncate rounded bg-sky-100 px-1 py-0.5 text-[10px] font-medium text-sky-800">
                                {dayLeaves.filter((l) => l.status === "approved").length} Leave
                              </div>
                            )}
                            {hasPresent && !hasApproved && (
                              <div className="truncate rounded bg-emerald-100 px-1 py-0.5 text-[10px] font-medium text-emerald-800">
                                {dayAtt.filter((a) => a.status === "present").length} Present
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-4 border-t pt-3 text-[11px] text-slate-600">
                    <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Pending Leave</span>
                    <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-sky-400" /> Approved Leave</span>
                    <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> Present</span>
                    <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-teal-600" /> Today</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="lg:col-span-4">
                <CardHeader className="border-b pb-3">
                  <CardTitle className="text-base">{format(selectedDay, "EEEE, dd MMM yyyy")}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 p-4">
                  <div>
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Leaves ({selectedDayEvents.dayLeaves.length})
                    </p>
                    {selectedDayEvents.dayLeaves.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-slate-200 py-4 text-center text-xs text-slate-400">
                        No leaves scheduled
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {selectedDayEvents.dayLeaves.map((lv) => (
                          <div key={lv.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-slate-900">
                                  {lv.doctor_name}
                                  {lv.staff_role && (
                                    <span className="ml-1.5 text-[10px] font-normal text-slate-500">
                                      ({prettyRole(lv.staff_role)})
                                    </span>
                                  )}
                                </p>
                                <p className="mt-0.5 capitalize text-slate-500">
                                  {lv.leave_type} · {Number(lv.total_days)}d{lv.reason ? ` · ${lv.reason}` : ""}
                                </p>
                              </div>
                              <Badge variant="outline" className={`shrink-0 capitalize text-[10px] ${STATUS_BADGE[lv.status] || ""}`}>
                                {lv.status}
                              </Badge>
                            </div>
                            {lv.booked_appointments_count && lv.booked_appointments_count > 0 ? (
                              <p className="mt-1.5 inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                                <AlertTriangle className="h-3 w-3" />
                                {lv.booked_appointments_count} booked appointment(s)
                              </p>
                            ) : null}
                            {isAdmin && lv.status === "pending" && (
                              <div className="mt-2.5 flex gap-1.5">
                                <Button type="button" size="sm" onClick={() => void handleDecision(lv.id, "approve")} className="h-7 flex-1 gap-1 bg-emerald-600 text-[11px] text-white hover:bg-emerald-700">
                                  <Check className="h-3 w-3" /> Approve
                                </Button>
                                <Button type="button" size="sm" variant="outline" onClick={() => { setRejectTarget(lv); setRejectReason(""); }} className="h-7 flex-1 gap-1 border-red-200 text-[11px] text-red-700 hover:bg-red-50">
                                  <X className="h-3 w-3" /> Reject
                                </Button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Attendance ({selectedDayEvents.dayAtt.length})
                    </p>
                    {selectedDayEvents.dayAtt.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-slate-200 py-4 text-center text-xs text-slate-400">
                        No attendance logs
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {selectedDayEvents.dayAtt.map((att) => (
                          <div key={att.id} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">
                            <span className="truncate font-medium text-slate-800">
                              {att.staff_name}
                              {att.staff_role && (
                                <span className="ml-1 text-[10px] font-normal text-slate-500">
                                  ({prettyRole(att.staff_role)})
                                </span>
                              )}
                            </span>
                            <Badge variant="outline" className="capitalize text-[10px]">
                              {att.status.replace("_", " ")}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* --- TAB 2: LEAVE REQUESTS --- */}
          <TabsContent value="leaves" className="mt-0">
            <Card>
              <CardHeader className="flex flex-col gap-3 pb-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle className="flex items-center gap-2 text-base">
                  {isAdmin ? "All Staff Leave Requests" : "My Leave Requests"}
                  <Badge variant="secondary">{filteredLeaves.length}</Badge>
                </CardTitle>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <Input
                      value={leaveSearch}
                      onChange={(e) => { setLeaveSearch(e.target.value); setLeavePage(1); }}
                      placeholder="Search staff or reason..."
                      className="h-8 w-44 pl-8 text-xs sm:w-52"
                    />
                  </div>
                  <div className="inline-flex gap-1 rounded-lg bg-slate-100 p-0.5 text-xs">
                    {["all", "pending", "approved", "rejected"].map((st) => (
                      <button key={st} type="button" onClick={() => { setStatusFilter(st); setLeavePage(1); }} className={`rounded-md px-2.5 py-1 capitalize transition ${statusFilter === st ? "bg-white font-medium text-teal-700 shadow-sm" : "text-slate-600"}`}>
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0 sm:p-6 sm:pt-0">
                {loading ? (
                  <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin text-teal-600" /> Loading requests...
                  </div>
                ) : filteredLeaves.length === 0 ? (
                  <p className="py-12 text-center text-sm text-muted-foreground">No leave requests found.</p>
                ) : (
                  <div className="overflow-x-auto rounded-lg border">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-slate-50/70">
                          <TableHead>Staff</TableHead>
                          <TableHead>Role</TableHead>
                          <TableHead>Dates</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Days</TableHead>
                          <TableHead>Clash</TableHead>
                          <TableHead>Status</TableHead>
                          {canApproveLeaves && <TableHead className="text-right">Action</TableHead>}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pagedLeaves.map((lv) => (
                          <TableRow key={lv.id}>
                            <TableCell>
                              <div className="font-medium">{lv.doctor_name}</div>
                              {lv.reason && <div className="text-xs text-muted-foreground">{lv.reason}</div>}
                              {lv.rejection_reason && <div className="text-xs text-red-600">Rejected: {lv.rejection_reason}</div>}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">{prettyRole(lv.staff_role)}</TableCell>
                            <TableCell className="text-sm">{lv.from_date}{lv.to_date !== lv.from_date ? ` → ${lv.to_date}` : ""}</TableCell>
                            <TableCell className="capitalize">{lv.leave_type}</TableCell>
                            <TableCell>{Number(lv.total_days)}</TableCell>
                            <TableCell>
                              {lv.booked_appointments_count && lv.booked_appointments_count > 0 ? (
                                <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                                  <AlertTriangle className="h-3 w-3" /> {lv.booked_appointments_count} booked
                                </span>
                              ) : (
                                <span className="text-xs text-muted-foreground">None</span>
                              )}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className={`capitalize ${STATUS_BADGE[lv.status] || ""}`}>{lv.status}</Badge>
                            </TableCell>
                            {canApproveLeaves && (
                              <TableCell className="text-right">
                                {lv.status === "pending" ? (
                                  <div className="inline-flex gap-1">
                                    <Button type="button" size="sm" variant="outline" onClick={() => void handleDecision(lv.id, "approve")} className="h-7 gap-1 border-emerald-200 text-xs text-emerald-700 hover:bg-emerald-50">
                                      <Check className="h-3 w-3" /> Approve
                                    </Button>
                                    <Button type="button" size="sm" variant="outline" onClick={() => { setRejectTarget(lv); setRejectReason(""); }} className="h-7 gap-1 border-red-200 text-xs text-red-700 hover:bg-red-50">
                                      <X className="h-3 w-3" /> Reject
                                    </Button>
                                  </div>
                                ) : (
                                  <span className="text-xs text-muted-foreground">—</span>
                                )}
                              </TableCell>
                            )}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    <ListPagination
                      currentPage={leavePage}
                      pageSize={leavePageSize}
                      totalItems={filteredLeaves.length}
                      itemLabel="requests"
                      onPageChange={setLeavePage}
                      onPageSizeChange={(sz) => { setLeavePageSize(sz); setLeavePage(1); }}
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* --- TAB 3: ATTENDANCE LOG --- */}
          <TabsContent value="attendance" className="mt-0">
            <Card>
              <CardHeader className="flex flex-col gap-3 pb-3 lg:flex-row lg:items-center lg:justify-between">
                <CardTitle className="flex items-center gap-2 text-base">
                  {isAdmin ? "All Staff Attendance" : "My Attendance"} — {format(currentMonth, "MMMM yyyy")}
                  <Badge variant="secondary">{filteredAttendance.length}</Badge>
                </CardTitle>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <Input
                      value={attSearch}
                      onChange={(e) => { setAttSearch(e.target.value); setAttPage(1); }}
                      placeholder="Search staff or date..."
                      className="h-8 w-44 pl-8 text-xs"
                    />
                  </div>
                  <div className="inline-flex gap-1 rounded-lg bg-slate-100 p-0.5 text-xs">
                    {[
                      { id: "all", label: "All" },
                      { id: "present", label: "Present" },
                      { id: "on_leave", label: "On Leave" },
                      { id: "half_day", label: "Half Day" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => { setAttStatusFilter(opt.id); setAttPage(1); }}
                        className={`rounded-md px-2.5 py-1 transition ${
                          attStatusFilter === opt.id ? "bg-white font-medium text-teal-700 shadow-sm" : "text-slate-600"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button type="button" variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => { setCurrentMonth((m) => subMonths(m, 1)); setAttPage(1); }}>
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </Button>
                    <Button type="button" variant="outline" size="icon" className="h-8 w-8 rounded-lg" onClick={() => { setCurrentMonth((m) => addMonths(m, 1)); setAttPage(1); }}>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0 sm:p-6 sm:pt-0">
                {filteredAttendance.length === 0 ? (
                  <p className="py-12 text-center text-sm text-muted-foreground">No attendance records for {format(currentMonth, "MMMM yyyy")}.</p>
                ) : (
                  <div className="overflow-x-auto rounded-xl border">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-slate-50/80">
                          <TableHead>Staff</TableHead>
                          <TableHead>Date</TableHead>
                          <TableHead>Check In</TableHead>
                          <TableHead>Check Out</TableHead>
                          <TableHead>Hours</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pagedAttendance.map((row) => {
                          const st = ATT_STATUS_STYLE[row.status] || { badge: "border-slate-200 bg-slate-50 text-slate-700", dot: "bg-slate-400" };
                          return (
                            <TableRow key={row.id} className="hover:bg-slate-50/60">
                              <TableCell>
                                <div className="flex items-center gap-2.5">
                                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-100 text-[11px] font-bold text-teal-800">
                                    {getInitials(row.staff_name)}
                                  </span>
                                  <div className="min-w-0">
                                    <p className="truncate font-semibold text-slate-900">{row.staff_name || `#${row.staff_id}`}</p>
                                    {row.staff_role && (
                                      <p className="text-[11px] text-slate-500">{prettyRole(row.staff_role)}</p>
                                    )}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell className="text-sm font-medium text-slate-700">{formatNiceDate(row.attendance_date)}</TableCell>
                              <TableCell className="text-sm text-slate-700">{row.check_in_at ? new Date(row.check_in_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : <span className="text-slate-300">—</span>}</TableCell>
                              <TableCell className="text-sm text-slate-700">{row.check_out_at ? new Date(row.check_out_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : <span className="text-slate-300">—</span>}</TableCell>
                              <TableCell className="text-sm font-medium text-slate-700">{row.working_minutes ? `${(row.working_minutes / 60).toFixed(1)}h` : <span className="text-slate-300">—</span>}</TableCell>
                              <TableCell>
                                <Badge variant="outline" className={`gap-1.5 capitalize font-medium ${st.badge}`}>
                                  <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                                  {row.status.replace("_", " ")}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                    <ListPagination
                      currentPage={attPage}
                      pageSize={attPageSize}
                      totalItems={filteredAttendance.length}
                      itemLabel="records"
                      onPageChange={setAttPage}
                      onPageSizeChange={(sz) => { setAttPageSize(sz); setAttPage(1); }}
                    />
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* --- TAB 4: DOCTOR'S OWN WEEKLY SHIFTS --- */}
          {isDoctor && selfStaffId > 0 && (
            <TabsContent value="shifts" className="mt-0">
              <DoctorScheduleCard doctorId={selfStaffId} clinicId={activeClinicId} isSelf shiftsOnly />
            </TabsContent>
          )}
        </Tabs>
      </div>

      {/* Apply Leave Dialog (Any Staff / Admin) */}
      <Dialog open={applyOpen} onOpenChange={setApplyOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Apply Leave</DialogTitle>
            <DialogDescription>
              {isAdmin
                ? "As Admin, your leave will be auto-approved and synced to attendance."
                : "Your request will be sent to Admin for approval."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <div className="space-y-1.5">
              <Label>Leave Type</Label>
              <Select value={leaveForm.leave_type} onValueChange={(v) => setLeaveForm((s) => ({ ...s, leave_type: v as LeaveType }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="casual">Casual</SelectItem>
                  <SelectItem value="sick">Sick</SelectItem>
                  <SelectItem value="earned">Earned</SelectItem>
                  <SelectItem value="conference">Conference</SelectItem>
                  <SelectItem value="emergency">Emergency</SelectItem>
                  <SelectItem value="unpaid">Unpaid</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>From Date</Label>
                <Input type="date" value={leaveForm.from_date} onChange={(e) => setLeaveForm((s) => ({ ...s, from_date: e.target.value, to_date: s.to_date >= e.target.value ? s.to_date : e.target.value }))} />
              </div>
              {!leaveForm.is_half_day ? (
                <div className="space-y-1.5">
                  <Label>To Date</Label>
                  <Input type="date" min={leaveForm.from_date} value={leaveForm.to_date} onChange={(e) => setLeaveForm((s) => ({ ...s, to_date: e.target.value }))} />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="space-y-1.5">
                    <Label>Start</Label>
                    <Input type="time" value={leaveForm.start_time} onChange={(e) => setLeaveForm((s) => ({ ...s, start_time: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>End</Label>
                    <Input type="time" value={leaveForm.end_time} onChange={(e) => setLeaveForm((s) => ({ ...s, end_time: e.target.value }))} />
                  </div>
                </div>
              )}
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
              <Checkbox checked={leaveForm.is_half_day} onCheckedChange={(c) => setLeaveForm((s) => ({ ...s, is_half_day: Boolean(c) }))} />
              Half-day / Partial block
            </label>
            <div className="space-y-1.5">
              <Label>Reason (Optional)</Label>
              <Input value={leaveForm.reason} onChange={(e) => setLeaveForm((s) => ({ ...s, reason: e.target.value }))} placeholder="e.g. Family function / Conference" />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setApplyOpen(false)}>Cancel</Button>
            <Button type="button" disabled={applying} onClick={() => void handleApplyMyLeave()} className="bg-teal-600 text-white hover:bg-teal-700">
              {applying ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {isAdmin ? "Add Leave" : "Submit Request"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Reason Dialog */}
      <Dialog open={Boolean(rejectTarget)} onOpenChange={(o) => !o && setRejectTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Leave Request</DialogTitle>
            <DialogDescription>
              {rejectTarget ? `${rejectTarget.doctor_name} (${rejectTarget.from_date}${rejectTarget.to_date !== rejectTarget.from_date ? ` → ${rejectTarget.to_date}` : ""})` : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-1">
            <Label>Reason (Optional)</Label>
            <Input value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="e.g. Heavy OPD schedule, please reschedule" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button type="button" variant="destructive" disabled={deciding} onClick={() => rejectTarget && void handleDecision(rejectTarget.id, "reject", rejectReason)}>
              {deciding ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Confirm Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
