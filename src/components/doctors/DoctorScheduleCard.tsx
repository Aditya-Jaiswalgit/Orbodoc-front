import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CalendarOff,
  Check,
  Clock,
  Copy,
  Loader2,
  LogIn,
  LogOut,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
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
  doctorScheduleService,
  type AttendanceResponse,
  type ConsultationModeScope,
  type DoctorLeaveItem,
  type DoctorShift,
  type LeaveType,
} from "@/services/api/doctorScheduleService";

const DAYS: Array<{ id: number; short: string; label: string }> = [
  { id: 1, short: "MON", label: "Monday" },
  { id: 2, short: "TUE", label: "Tuesday" },
  { id: 3, short: "WED", label: "Wednesday" },
  { id: 4, short: "THU", label: "Thursday" },
  { id: 5, short: "FRI", label: "Friday" },
  { id: 6, short: "SAT", label: "Saturday" },
  { id: 0, short: "SUN", label: "Sunday" },
];

const LEAVE_STATUS_STYLE: Record<string, string> = {
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  approved: "border-emerald-200 bg-emerald-50 text-emerald-700",
  rejected: "border-red-200 bg-red-50 text-red-700",
  cancelled: "border-slate-200 bg-slate-100 text-slate-600",
};

interface DoctorScheduleCardProps {
  doctorId: string | number;
  clinicId?: string | number | null;
  isAdmin?: boolean;
  isSelf?: boolean;
  shiftsOnly?: boolean;
}

export function DoctorScheduleCard({
  doctorId,
  clinicId,
  isAdmin = false,
  isSelf = false,
  shiftsOnly = false,
}: DoctorScheduleCardProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [hasCustom, setHasCustom] = useState(false);
  const [shifts, setShifts] = useState<DoctorShift[]>([]);
  const [leaves, setLeaves] = useState<DoctorLeaveItem[]>([]);
  const [leaveSummary, setLeaveSummary] = useState({ year: new Date().getFullYear(), total_approved_days: 0, pending_count: 0 });
  const [attendance, setAttendance] = useState<AttendanceResponse | null>(null);
  const [checking, setChecking] = useState(false);

  const [leaveForm, setLeaveForm] = useState({
    leave_type: "casual" as LeaveType,
    from_date: "",
    to_date: "",
    is_half_day: false,
    start_time: "09:00",
    end_time: "13:00",
    reason: "",
  });

  const loadAll = useCallback(async () => {
    if (!doctorId) return;
    try {
      setLoading(true);
      const [sched, att] = await Promise.all([
        doctorScheduleService.getSchedule({ doctorId, clinicId }),
        shiftsOnly
          ? Promise.resolve(null)
          : doctorScheduleService.getAttendance({ staffId: doctorId, clinicId }).catch(() => null),
      ]);
      setHasCustom(Boolean(sched?.has_custom_schedule));
      setShifts(Array.isArray(sched?.shifts) ? sched.shifts : []);
      setLeaves(Array.isArray(sched?.leaves) ? sched.leaves : []);
      if (sched?.leave_summary) setLeaveSummary(sched.leave_summary);
      if (att) setAttendance(att);
    } catch {
      // non-blocking
    } finally {
      setLoading(false);
    }
  }, [clinicId, doctorId, shiftsOnly]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const addShift = (dayOfWeek: number) => {
    const existing = shifts.filter((s) => s.day_of_week === dayOfWeek);
    setShifts((prev) => [
      ...prev,
      {
        day_of_week: dayOfWeek,
        start_time: existing.length === 0 ? "09:00" : "17:00",
        end_time: existing.length === 0 ? "13:00" : "20:00",
        slot_duration_min: 15,
        max_patients: null,
        consultation_mode: "both",
      },
    ]);
  };

  const updateShift = (idx: number, patch: Partial<DoctorShift>) => {
    setShifts((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const removeShift = (idx: number) => {
    setShifts((prev) => prev.filter((_, i) => i !== idx));
  };

  const toggleDay = (dayOfWeek: number, enabled: boolean) => {
    if (!enabled) {
      setShifts((prev) => prev.filter((s) => s.day_of_week !== dayOfWeek));
    } else if (!shifts.some((s) => s.day_of_week === dayOfWeek)) {
      addShift(dayOfWeek);
    }
  };

  const applyStandardPreset = () => {
    const next: DoctorShift[] = [];
    for (const d of [1, 2, 3, 4, 5]) {
      next.push(
        { day_of_week: d, start_time: "09:00", end_time: "13:00", slot_duration_min: 15, max_patients: null, consultation_mode: "both" },
        { day_of_week: d, start_time: "17:00", end_time: "20:00", slot_duration_min: 15, max_patients: null, consultation_mode: "both" },
      );
    }
    next.push({ day_of_week: 6, start_time: "10:00", end_time: "13:00", slot_duration_min: 20, max_patients: null, consultation_mode: "both" });
    setShifts(next);
    toast.info("Mon–Fri (9–1 & 5–8) + Sat preset loaded — click Save Schedule");
  };

  const copyMondayToWeekdays = () => {
    const mon = shifts.filter((s) => s.day_of_week === 1);
    if (!mon.length) {
      toast.error("Please add at least one shift on Monday first");
      return;
    }
    const others = shifts.filter((s) => ![1, 2, 3, 4, 5].includes(s.day_of_week));
    const copied: DoctorShift[] = [];
    for (const d of [1, 2, 3, 4, 5]) {
      for (const m of mon) copied.push({ ...m, day_of_week: d });
    }
    setShifts([...copied, ...others]);
    toast.success("Copied Monday shifts to Mon–Fri");
  };

  const handleSaveShifts = async () => {
    try {
      setSaving(true);
      const res = await doctorScheduleService.saveSchedule(doctorId, { clinic_id: clinicId, shifts });
      setShifts(res.shifts || []);
      setHasCustom(Boolean(res.has_custom_schedule));
      toast.success("Weekly OPD schedule saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save schedule");
    } finally {
      setSaving(false);
    }
  };

  const handleResetShifts = async () => {
    try {
      setSaving(true);
      await doctorScheduleService.saveSchedule(doctorId, { clinic_id: clinicId, reset_to_default: true });
      setShifts([]);
      setHasCustom(false);
      toast.success("Reset to default slots");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to reset");
    } finally {
      setSaving(false);
    }
  };

  const handleApplyLeave = async () => {
    if (!leaveForm.from_date) return toast.error("Please select a leave date");
    try {
      setSaving(true);
      const res = await doctorScheduleService.applyLeave(doctorId, {
        clinic_id: clinicId,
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
          ? `Leave approved (${res.total_days} day${res.total_days > 1 ? "s" : ""})`
          : "Leave request sent to Admin for approval",
      );
      if (res.booked_appointments_count > 0) {
        toast.warning(`${res.booked_appointments_count} appointment(s) already booked!`);
      }
      setLeaveForm({ leave_type: "casual", from_date: "", to_date: "", is_half_day: false, start_time: "09:00", end_time: "13:00", reason: "" });
      void loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to submit leave");
    } finally {
      setSaving(false);
    }
  };

  const handleDecision = async (leaveId: number, decision: "approve" | "reject") => {
    try {
      await doctorScheduleService.decideLeave(leaveId, { decision });
      toast.success(decision === "approve" ? "Leave approved" : "Leave rejected");
      void loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update leave");
    }
  };

  const handleDeleteLeave = async (leaveId: number) => {
    try {
      await doctorScheduleService.deleteLeave(doctorId, leaveId);
      toast.success("Leave removed");
      void loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove leave");
    }
  };

  const handleCheckIn = async () => {
    try {
      setChecking(true);
      await doctorScheduleService.checkIn(clinicId);
      toast.success("Checked in for today");
      void loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Check-in failed");
    } finally {
      setChecking(false);
    }
  };

  const handleCheckOut = async () => {
    try {
      setChecking(true);
      await doctorScheduleService.checkOut(clinicId);
      toast.success("Checked out for today");
      void loadAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Check-out failed");
    } finally {
      setChecking(false);
    }
  };

  const workingDaysCount = new Set(shifts.map((s) => s.day_of_week)).size;

  const shiftsContent = (
    <div className="space-y-4">
      {/* Summary & Action Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-gradient-to-r from-teal-50/60 via-white to-cyan-50/50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="border-teal-200 bg-white px-2.5 py-1 text-xs font-semibold text-teal-800">
            {workingDaysCount} Working {workingDaysCount === 1 ? "Day" : "Days"}
          </Badge>
          <Badge variant="outline" className="border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700">
            {shifts.length} Total {shifts.length === 1 ? "Shift" : "Shifts"}
          </Badge>
          <Badge variant="outline" className="border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-500">
            {7 - workingDaysCount} Days Off
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button type="button" variant="outline" size="sm" onClick={applyStandardPreset} className="h-8 gap-1 rounded-lg bg-white text-xs hover:border-teal-300 hover:bg-teal-50">
            <Sparkles className="h-3.5 w-3.5 text-teal-600" />
            9–1 &amp; 5–8 Preset
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={copyMondayToWeekdays} className="h-8 gap-1 rounded-lg bg-white text-xs hover:border-teal-300 hover:bg-teal-50">
            <Copy className="h-3.5 w-3.5 text-slate-600" />
            Copy Mon → Fri
          </Button>
          {hasCustom && (
            <Button type="button" variant="outline" size="sm" disabled={saving} onClick={() => void handleResetShifts()} className="h-8 gap-1 rounded-lg bg-white text-xs text-slate-600">
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          )}
          <Button type="button" size="sm" disabled={saving} onClick={() => void handleSaveShifts()} className="h-8 gap-1.5 rounded-lg bg-teal-600 px-4 text-xs font-semibold text-white shadow-sm hover:bg-teal-700">
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save Schedule
          </Button>
        </div>
      </div>

      {/* Modern Day Cards */}
      <div className="space-y-2">
        {DAYS.map((day) => {
          const dayShifts = shifts
            .map((s, idx) => ({ shift: s, idx }))
            .filter((x) => x.shift.day_of_week === day.id);
          const enabled = dayShifts.length > 0;
          return (
            <div
              key={day.id}
              className={`rounded-xl border px-3.5 py-3 transition ${
                enabled
                  ? "border-teal-200/80 bg-white shadow-xs"
                  : "border-dashed border-slate-200 bg-slate-50/60"
              }`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                <div className="flex w-32 shrink-0 items-center gap-2.5 pt-0.5">
                  <Checkbox checked={enabled} onCheckedChange={(c) => toggleDay(day.id, Boolean(c))} />
                  <span
                    className={`inline-flex h-7 w-11 items-center justify-center rounded-lg text-[11px] font-bold tracking-wide ${
                      enabled ? "bg-teal-600 text-white" : "bg-slate-200 text-slate-500"
                    }`}
                  >
                    {day.short}
                  </span>
                  <span className="hidden text-xs font-medium text-slate-600 lg:inline">{day.label.slice(0, 3)}</span>
                </div>

                {!enabled ? (
                  <div className="flex flex-1 items-center justify-between pt-1">
                    <span className="text-xs font-medium text-slate-400">Day Off — no slots generated</span>
                    <Button type="button" variant="ghost" size="sm" onClick={() => addShift(day.id)} className="h-7 gap-1 px-2 text-xs text-teal-700 hover:bg-teal-50">
                      <Plus className="h-3.5 w-3.5" /> Add Shift
                    </Button>
                  </div>
                ) : (
                  <div className="flex-1 space-y-2">
                    {dayShifts.map(({ shift, idx }, localIdx) => (
                      <div key={idx} className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-2.5 py-2">
                        <Badge variant="outline" className="hidden border-slate-200 bg-white text-[10px] font-semibold text-slate-500 sm:inline-flex">
                          #{localIdx + 1}
                        </Badge>
                        <div className="flex items-center gap-1.5">
                          <Input type="time" value={shift.start_time} onChange={(e) => updateShift(idx, { start_time: e.target.value })} className="h-8 w-[112px] bg-white text-xs" />
                          <span className="text-xs text-slate-400">→</span>
                          <Input type="time" value={shift.end_time} onChange={(e) => updateShift(idx, { end_time: e.target.value })} className="h-8 w-[112px] bg-white text-xs" />
                        </div>
                        <Select value={String(shift.slot_duration_min)} onValueChange={(v) => updateShift(idx, { slot_duration_min: Number(v) })}>
                          <SelectTrigger className="h-8 w-[82px] bg-white text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {[10, 15, 20, 30, 45, 60].map((m) => <SelectItem key={m} value={String(m)}>{m} min</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <Select value={shift.consultation_mode} onValueChange={(v) => updateShift(idx, { consultation_mode: v as ConsultationModeScope })}>
                          <SelectTrigger className="h-8 w-[106px] bg-white text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="both">Both Modes</SelectItem>
                            <SelectItem value="in_person">In-Person</SelectItem>
                            <SelectItem value="video">Video Only</SelectItem>
                          </SelectContent>
                        </Select>
                        <Input
                          type="number"
                          min="1"
                          value={shift.max_patients ?? ""}
                          onChange={(e) => updateShift(idx, { max_patients: e.target.value === "" ? null : Number(e.target.value) })}
                          placeholder="Max cap"
                          title="Max patients per shift (optional)"
                          className="h-8 w-[82px] bg-white text-xs"
                        />
                        <Button type="button" variant="ghost" size="icon" className="ml-auto h-7 w-7 text-slate-400 hover:bg-red-50 hover:text-red-600" onClick={() => removeShift(idx)} title="Remove shift">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {enabled && (
                  <Button type="button" variant="outline" size="sm" onClick={() => addShift(day.id)} className="h-8 shrink-0 gap-1 rounded-lg border-teal-200 px-2.5 text-xs text-teal-700 hover:bg-teal-50">
                    <Plus className="h-3.5 w-3.5" /> Shift
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <section className="rounded-2xl border bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 font-semibold text-slate-900">
            <CalendarClock className="h-4 w-4 text-teal-600" />
            {shiftsOnly ? "My Weekly OPD Shifts" : "Availability, Leaves & Attendance"}
            <Badge variant="outline" className={hasCustom ? "border-teal-200 bg-teal-50 text-[10px] text-teal-700" : "border-slate-200 bg-slate-50 text-[10px] text-slate-600"}>
              {hasCustom ? "Custom Shifts" : "Default 8 AM–11:30 PM"}
            </Badge>
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            {shiftsOnly
              ? "Configure your day-wise shifts, slot duration, consultation mode & patient caps."
              : "Manage weekly OPD shifts, leave approvals & attendance."}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-10 text-xs text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-teal-600" />
          Loading schedule...
        </div>
      ) : shiftsOnly ? (
        shiftsContent
      ) : (
        <Tabs defaultValue="shifts" className="w-full">
          <TabsList className="mb-3 h-auto flex-wrap justify-start gap-1 bg-slate-100 p-1">
            <TabsTrigger value="shifts" className="gap-1.5 text-xs">
              <Clock className="h-3.5 w-3.5" /> Weekly Shifts
            </TabsTrigger>
            <TabsTrigger value="leaves" className="gap-1.5 text-xs">
              <CalendarOff className="h-3.5 w-3.5" /> Leaves
              {leaveSummary.pending_count > 0 && (
                <span className="ml-1 rounded-full bg-amber-500 px-1.5 text-[10px] text-white">
                  {leaveSummary.pending_count}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="attendance" className="gap-1.5 text-xs">
              <Check className="h-3.5 w-3.5" /> Attendance
            </TabsTrigger>
          </TabsList>

          <TabsContent value="shifts">{shiftsContent}</TabsContent>

          <TabsContent value="leaves" className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline" className="border-slate-200 bg-slate-50 text-xs text-slate-700">
                {leaveSummary.year} Approved: <strong className="ml-1">{leaveSummary.total_approved_days} days</strong>
              </Badge>
              <Badge variant="outline" className="border-amber-200 bg-amber-50 text-xs text-amber-700">
                Pending: <strong className="ml-1">{leaveSummary.pending_count}</strong>
              </Badge>
            </div>
            <div className="grid gap-3 md:grid-cols-12">
              <div className="flex flex-col items-center rounded-lg border border-slate-200 bg-white p-2 md:col-span-5">
                <Calendar
                  mode="single"
                  selected={leaveForm.from_date ? new Date(`${leaveForm.from_date}T00:00:00`) : undefined}
                  onSelect={(d) => {
                    if (!d) return;
                    const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
                    setLeaveForm((s) => ({ ...s, from_date: ds, to_date: s.to_date && s.to_date >= ds ? s.to_date : ds }));
                  }}
                  modifiers={{
                    approved: leaves.filter((l) => l.status === "approved").flatMap((l) => {
                      const arr: Date[] = []; const cur = new Date(`${l.from_date}T00:00:00`); const end = new Date(`${l.to_date}T00:00:00`); let g = 0;
                      while (cur <= end && g < 60) { arr.push(new Date(cur)); cur.setDate(cur.getDate() + 1); g += 1; }
                      return arr;
                    }),
                    pending: leaves.filter((l) => l.status === "pending").flatMap((l) => {
                      const arr: Date[] = []; const cur = new Date(`${l.from_date}T00:00:00`); const end = new Date(`${l.to_date}T00:00:00`); let g = 0;
                      while (cur <= end && g < 60) { arr.push(new Date(cur)); cur.setDate(cur.getDate() + 1); g += 1; }
                      return arr;
                    }),
                  }}
                  modifiersClassNames={{
                    approved: "bg-sky-100 text-sky-800 font-semibold rounded-md",
                    pending: "bg-amber-100 text-amber-800 font-semibold rounded-md",
                  }}
                  className="p-1"
                />
              </div>
              <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/60 p-3 md:col-span-7">
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-[11px]">Type</Label>
                    <Select value={leaveForm.leave_type} onValueChange={(v) => setLeaveForm((s) => ({ ...s, leave_type: v as LeaveType }))}>
                      <SelectTrigger className="h-8 bg-white text-xs"><SelectValue /></SelectTrigger>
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
                  <div className="space-y-1">
                    <Label className="text-[11px]">From Date</Label>
                    <Input type="date" value={leaveForm.from_date} onChange={(e) => setLeaveForm((s) => ({ ...s, from_date: e.target.value, to_date: s.to_date || e.target.value }))} className="h-8 bg-white text-xs" />
                  </div>
                  {!leaveForm.is_half_day ? (
                    <div className="space-y-1">
                      <Label className="text-[11px]">To Date</Label>
                      <Input type="date" value={leaveForm.to_date} min={leaveForm.from_date} onChange={(e) => setLeaveForm((s) => ({ ...s, to_date: e.target.value }))} className="h-8 bg-white text-xs" />
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-1.5">
                      <Input type="time" value={leaveForm.start_time} onChange={(e) => setLeaveForm((s) => ({ ...s, start_time: e.target.value }))} className="h-8 bg-white text-xs" />
                      <Input type="time" value={leaveForm.end_time} onChange={(e) => setLeaveForm((s) => ({ ...s, end_time: e.target.value }))} className="h-8 bg-white text-xs" />
                    </div>
                  )}
                  <div className="space-y-1">
                    <Label className="text-[11px]">Reason</Label>
                    <Input value={leaveForm.reason} onChange={(e) => setLeaveForm((s) => ({ ...s, reason: e.target.value }))} placeholder="Optional" className="h-8 bg-white text-xs" />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                    <Checkbox checked={leaveForm.is_half_day} onCheckedChange={(c) => setLeaveForm((s) => ({ ...s, is_half_day: Boolean(c) }))} />
                    Half-day / Partial block
                  </label>
                  <Button type="button" size="sm" disabled={saving} onClick={() => void handleApplyLeave()} className="h-8 gap-1 bg-teal-600 text-xs text-white hover:bg-teal-700">
                    <Plus className="h-3.5 w-3.5" /> {isAdmin ? "Add Leave (Auto-Approve)" : "Apply Leave"}
                  </Button>
                </div>
              </div>
            </div>
            {leaves.map((lv) => (
              <div key={lv.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">
                <div>
                  <span className="font-semibold text-slate-900">{lv.from_date}{lv.to_date !== lv.from_date ? ` → ${lv.to_date}` : ""}</span>
                  <Badge variant="outline" className="ml-1.5 capitalize text-[10px]">{lv.leave_type}</Badge>
                  <Badge variant="outline" className={`ml-1.5 capitalize text-[10px] ${LEAVE_STATUS_STYLE[lv.status] || ""}`}>{lv.status}</Badge>
                  {lv.booked_appointments_count ? (
                    <span className="ml-1.5 inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-800">
                      <AlertTriangle className="h-3 w-3" /> {lv.booked_appointments_count} booked
                    </span>
                  ) : null}
                </div>
                <div className="flex items-center gap-1">
                  {isAdmin && lv.status === "pending" && (
                    <>
                      <Button type="button" variant="outline" size="sm" onClick={() => void handleDecision(lv.id, "approve")} className="h-7 gap-1 border-emerald-200 text-[11px] text-emerald-700">Approve</Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => void handleDecision(lv.id, "reject")} className="h-7 gap-1 border-red-200 text-[11px] text-red-700">Reject</Button>
                    </>
                  )}
                  {(isAdmin || lv.status === "pending") && (
                    <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-slate-400 hover:text-red-600" onClick={() => void handleDeleteLeave(lv.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="attendance" className="space-y-3">
            {isSelf && (
              <div className="flex items-center justify-between rounded-lg border border-teal-200 bg-teal-50/60 px-3 py-2.5 text-xs">
                <span>{attendance?.today?.check_in_at ? `In: ${new Date(attendance.today.check_in_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Not checked in"}</span>
                {!attendance?.today?.check_in_at ? (
                  <Button type="button" size="sm" disabled={checking} onClick={() => void handleCheckIn()} className="h-8 gap-1 bg-teal-600 text-white"><LogIn className="h-3.5 w-3.5" /> Check In</Button>
                ) : !attendance?.today?.check_out_at ? (
                  <Button type="button" size="sm" variant="outline" disabled={checking} onClick={() => void handleCheckOut()} className="h-8 gap-1 border-teal-300 text-teal-800"><LogOut className="h-3.5 w-3.5" /> Check Out</Button>
                ) : <Badge className="bg-emerald-600 text-white">Done</Badge>}
              </div>
            )}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2"><p className="text-[10px] uppercase text-emerald-700">Present</p><p className="text-lg font-bold text-emerald-900">{attendance?.summary.present ?? 0}</p></div>
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2"><p className="text-[10px] uppercase text-amber-700">Half Day</p><p className="text-lg font-bold text-amber-900">{attendance?.summary.half_day ?? 0}</p></div>
              <div className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2"><p className="text-[10px] uppercase text-sky-700">On Leave</p><p className="text-lg font-bold text-sky-900">{attendance?.summary.on_leave ?? 0}</p></div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"><p className="text-[10px] uppercase text-slate-600">Hours</p><p className="text-lg font-bold text-slate-900">{attendance?.summary.total_hours ?? 0}h</p></div>
            </div>
          </TabsContent>
        </Tabs>
      )}
    </section>
  );
}
