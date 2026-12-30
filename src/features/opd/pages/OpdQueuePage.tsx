import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  Maximize2,
  Minimize2,
  Printer,
  RefreshCw,
  ShieldOff,
  Stethoscope,
  Ticket,
  Tv,
  UserCheck,
  UserX,
  Volume2,
  VolumeX,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useObjectPermission } from "@/features/permissions/useObjectPermission";
import { OpdConsultationDialog } from "@/components/opd/OpdConsultationDialog";
import { getNotificationSocket } from "@/services/notifications/socket";
import {
  opdQueueService,
  printTokenSlip,
  type OpdQueueResponse,
  type QueueAppointmentItem,
} from "@/services/api/opdQueueService";

const isEmrg = (item?: QueueAppointmentItem | null) =>
  Boolean(item && (Number(item.is_emergency) === 1 || String(item.consultation_type_code || "").toUpperCase() === "EMRG"));

const playGentleChime = () => {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // ignore autoplay restriction
  }
};

export default function OpdQueuePage() {
  const { activeClinicId, role } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const isTvMode = searchParams.get("mode") === "tv";
  const isSuperAdmin = String(role || "").toLowerCase() === "super_admin";
  const perm = useObjectPermission("opd_queue");
  const canViewQueue = isSuperAdmin || perm.canView;
  const canCheckIn = isSuperAdmin || perm.canAdd;
  const canManageQueue = isSuperAdmin || perm.canEdit || perm.canExecute;
  const consultPerm = useObjectPermission("opd_consultation");
  const canOpenConsult = isSuperAdmin || consultPerm.canView;
  const [consultApptId, setConsultApptId] = useState<number | null>(null);
  const [consultOpen, setConsultOpen] = useState(false);

  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [doctorFilter, setDoctorFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [soundOn, setSoundOn] = useState(true);
  const [nowClock, setNowClock] = useState(() => new Date());
  const prevServingRef = useRef<string>("");

  const [queue, setQueue] = useState<OpdQueueResponse>({
    date,
    clinic_id: activeClinicId || null,
    now_serving: [],
    waiting: [],
    scheduled: [],
    completed: [],
    no_show: [],
    stats: { total: 0, now_serving: 0, waiting: 0, scheduled: 0, completed: 0, no_show: 0 },
  });

  const loadQueue = useCallback(async (silent = false) => {
    if (!canViewQueue) {
      setLoading(false);
      return;
    }
    try {
      if (!silent) setLoading(true);
      const data = await opdQueueService.getQueue({
        clinicId: isSuperAdmin ? null : activeClinicId,
        date,
        doctorId: doctorFilter,
      });
      if (data) {
        const currentServingKey = (data.now_serving || []).map((x) => x.token_label || x.id).join(",");
        if (prevServingRef.current && currentServingKey && currentServingKey !== prevServingRef.current && soundOn) {
          playGentleChime();
        }
        prevServingRef.current = currentServingKey;
        setQueue(data);
      }
    } catch (err) {
      if (!silent) toast.error(err instanceof Error ? err.message : "Failed to load OPD queue");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [activeClinicId, canViewQueue, date, doctorFilter, isSuperAdmin, soundOn]);

  useEffect(() => {
    void loadQueue(false);
  }, [loadQueue]);

  // Live clock for TV mode
  useEffect(() => {
    if (!isTvMode) return;
    const t = window.setInterval(() => setNowClock(new Date()), 1000);
    return () => window.clearInterval(t);
  }, [isTvMode]);

  // Real-time Socket.IO auto-refresh!
  useEffect(() => {
    const socket = getNotificationSocket();
    if (!socket) return;
    const handler = (payload: { clinic_id?: number; date?: string }) => {
      if (payload?.date && payload.date !== date) return;
      if (!isSuperAdmin && activeClinicId && payload?.clinic_id && Number(payload.clinic_id) !== Number(activeClinicId)) {
        return;
      }
      void loadQueue(true);
    };
    socket.on("queue:updated", handler);
    return () => {
      socket.off("queue:updated", handler);
    };
  }, [activeClinicId, date, isSuperAdmin, loadQueue]);

  const doctorOptions = useMemo(() => {
    const map = new Map<number, string>();
    [...queue.now_serving, ...queue.waiting, ...queue.scheduled, ...queue.completed, ...queue.no_show].forEach((item) => {
      if (item.doctor_id && item.doctor_name) map.set(item.doctor_id, item.doctor_name);
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id: String(id), name }));
  }, [queue]);

  const handleCheckIn = async (item: QueueAppointmentItem) => {
    try {
      setBusyId(item.id);
      const res = await opdQueueService.checkIn(item.id);
      toast.success(`Checked in — Token ${res.token_label}`);
      void loadQueue(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Check-in failed");
    } finally {
      setBusyId(null);
    }
  };

  const handleStatus = async (item: QueueAppointmentItem, status: "in_consultation" | "completed" | "no_show" | "waiting") => {
    try {
      setBusyId(item.id);
      await opdQueueService.updateStatus(item.id, status);
      toast.success(`${item.token_label || "Patient"} → ${status.replace("_", " ")}`);
      void loadQueue(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Status update failed");
    } finally {
      setBusyId(null);
    }
  };

  const handleCallNext = async () => {
    const next = queue.waiting[0];
    if (!next) return toast.info("No patients waiting in queue");
    await handleStatus(next, "in_consultation");
  };

  const toggleTvMode = () => {
    const next = new URLSearchParams(searchParams);
    if (isTvMode) next.delete("mode");
    else next.set("mode", "tv");
    setSearchParams(next, { replace: true });
  };

  if (!canViewQueue) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[60vh] items-center justify-center p-6">
          <Card className="w-full max-w-md border-slate-200 text-center">
            <CardContent className="space-y-3 py-10">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                <ShieldOff className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900">OPD Queue Disabled</h2>
              <p className="text-sm text-muted-foreground">
                This module is turned off for your facility plan or role permissions.
              </p>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  // --- FULL-SCREEN TV WAITING ROOM DISPLAY MODE ---
  if (isTvMode) {
    const primary = queue.now_serving[0];
    return (
      <div className="flex min-h-screen flex-col bg-slate-950 p-6 text-white sm:p-10">
        <div className="flex items-center justify-between border-b border-slate-800 pb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-600">
              <Tv className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {primary?.clinic_name || "OPD Waiting Queue"}
              </h1>
              <p className="text-sm text-slate-400">Live Token Display · {date}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-2xl font-bold tabular-nums text-teal-400">
                {nowClock.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
              </p>
            </div>
            <Button type="button" variant="outline" size="icon" onClick={() => setSoundOn((s) => !s)} className="border-slate-700 bg-slate-900 text-white hover:bg-slate-800">
              {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={toggleTvMode} className="gap-1.5 border-slate-700 bg-slate-900 text-white hover:bg-slate-800">
              <Minimize2 className="h-4 w-4" /> Exit TV
            </Button>
          </div>
        </div>

        <div className="mt-8 grid flex-1 gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-center rounded-3xl border border-teal-500/40 bg-gradient-to-br from-teal-900/60 via-slate-900 to-slate-950 p-10 text-center lg:col-span-7">
            <p className="text-lg font-semibold uppercase tracking-[0.2em] text-teal-300">
              Now Serving
            </p>
            {primary ? (
              <>
                {isEmrg(primary) ? (
                  <p className="mt-3 inline-flex self-center rounded-full bg-rose-600 px-4 py-1 text-sm font-bold uppercase tracking-widest text-white">
                    Emergency Priority
                  </p>
                ) : null}
                <p className={`my-6 text-7xl font-black tracking-wider sm:text-9xl ${isEmrg(primary) ? "text-rose-400" : "text-white"}`}>
                  {primary.token_label || `T-${primary.token_number}`}
                </p>
                <p className="text-3xl font-bold text-teal-200">{primary.patient_name}</p>
                <p className="mt-2 text-xl text-slate-300">
                  {primary.doctor_name}
                  {primary.department_name ? ` · ${primary.department_name}` : ""}
                </p>
              </>
            ) : (
              <p className="my-12 text-4xl font-semibold text-slate-500">Waiting for next patient...</p>
            )}
          </div>

          <div className="flex flex-col rounded-3xl border border-slate-800 bg-slate-900/70 p-7 lg:col-span-5">
            <p className="mb-5 text-lg font-semibold uppercase tracking-widest text-amber-300">
              Up Next ({queue.waiting.length})
            </p>
            <div className="space-y-3">
              {queue.waiting.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className={`flex items-center justify-between rounded-2xl border px-5 py-4 ${
                    isEmrg(item)
                      ? "border-rose-500/70 bg-rose-950/50"
                      : "border-slate-800 bg-slate-950/70"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className={`text-3xl font-black ${isEmrg(item) ? "text-rose-300" : "text-white"}`}>
                        {item.token_label || `T-${item.token_number}`}
                      </p>
                      {isEmrg(item) ? (
                        <span className="rounded bg-rose-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                          Urgent
                        </span>
                      ) : null}
                    </div>
                    <p className="text-sm text-slate-400">{item.doctor_name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold text-slate-200">{item.patient_name}</p>
                    <p className="text-xs text-slate-500">{item.appointment_time.slice(0, 5)}</p>
                  </div>
                </div>
              ))}
              {queue.waiting.length === 0 && (
                <p className="py-12 text-center text-lg text-slate-500">No patients waiting</p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const activeServing = queue.now_serving[0];

  return (
    <DashboardLayout>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
              <Ticket className="h-6 w-6 text-teal-600" />
              Live OPD Queue
            </h1>
            <p className="text-sm text-muted-foreground">
              Real-time token check-in, call next &amp; waiting-room TV screen.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-9 w-[150px]" />
            <Select value={doctorFilter} onValueChange={setDoctorFilter}>
              <SelectTrigger className="h-9 w-[180px]"><SelectValue placeholder="All Doctors" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Doctors</SelectItem>
                {doctorOptions.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button type="button" variant="outline" size="icon" className="h-9 w-9" onClick={() => void loadQueue(false)} title="Refresh">
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
            <Button type="button" onClick={toggleTvMode} className="h-9 gap-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800">
              <Maximize2 className="h-4 w-4" /> TV Display
            </Button>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { label: "Waiting", val: queue.stats.waiting, cls: "border-amber-200 bg-amber-50/70 text-amber-900" },
            { label: "In Consultation", val: queue.stats.now_serving, cls: "border-teal-200 bg-teal-50/70 text-teal-900" },
            { label: "Scheduled", val: queue.stats.scheduled, cls: "border-sky-200 bg-sky-50/70 text-sky-900" },
            { label: "Completed", val: queue.stats.completed, cls: "border-emerald-200 bg-emerald-50/70 text-emerald-900" },
            { label: "No Show", val: queue.stats.no_show, cls: "border-rose-200 bg-rose-50/70 text-rose-900" },
          ].map((k) => (
            <div key={k.label} className={`rounded-xl border px-4 py-3 ${k.cls}`}>
              <p className="text-[11px] font-medium uppercase opacity-75">{k.label}</p>
              <p className="mt-0.5 text-2xl font-bold">{k.val}</p>
            </div>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-teal-600" /> Loading live queue...
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-12">
            {/* NOW SERVING */}
            <Card className="border-teal-200 bg-gradient-to-br from-teal-50/80 via-white to-cyan-50/40 lg:col-span-5">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center justify-between text-base text-teal-900">
                  <span>Now Serving</span>
                  {canManageQueue ? (
                    <Button type="button" size="sm" disabled={queue.waiting.length === 0 || busyId !== null} onClick={() => void handleCallNext()} className="h-8 gap-1 bg-teal-600 text-xs text-white hover:bg-teal-700">
                      Call Next <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  ) : null}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {activeServing ? (
                  <div className="rounded-2xl border border-teal-200 bg-white p-6 text-center shadow-sm">
                    <p className="text-xs font-semibold uppercase tracking-widest text-teal-600">Active Token</p>
                    <p className="my-2 text-5xl font-black tracking-wide text-slate-900">
                      {activeServing.token_label || `T-${activeServing.token_number}`}
                    </p>
                    <p className="text-lg font-bold text-slate-800">{activeServing.patient_name}</p>
                    {activeServing.uhid && <p className="text-xs text-teal-700">{activeServing.uhid}</p>}
                    <p className="mt-1 text-xs text-slate-500">
                      {activeServing.doctor_name}
                      {activeServing.department_name ? ` · ${activeServing.department_name}` : ""}
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-2">
                      {canOpenConsult ? (
                        <Button type="button" size="sm" onClick={() => { setConsultApptId(activeServing.id); setConsultOpen(true); }} className="gap-1 bg-teal-600 text-white hover:bg-teal-700">
                          <Stethoscope className="h-4 w-4" /> Consultation
                        </Button>
                      ) : null}
                      {canManageQueue ? (
                        <>
                          <Button type="button" size="sm" disabled={busyId === activeServing.id} onClick={() => void handleStatus(activeServing, "completed")} className="gap-1 bg-emerald-600 text-white hover:bg-emerald-700">
                            <CheckCircle2 className="h-4 w-4" /> Complete
                          </Button>
                          <Button type="button" size="sm" variant="outline" disabled={busyId === activeServing.id} onClick={() => void handleStatus(activeServing, "no_show")} className="gap-1 border-rose-200 text-rose-700 hover:bg-rose-50">
                            <UserX className="h-4 w-4" /> No Show
                          </Button>
                        </>
                      ) : null}
                      <Button type="button" size="sm" variant="outline" onClick={() => printTokenSlip({
                        clinicName: activeServing.clinic_name,
                        tokenLabel: activeServing.token_label || `T-${activeServing.token_number}`,
                        patientName: activeServing.patient_name,
                        uhid: activeServing.uhid,
                        patientCode: activeServing.patient_code,
                        doctorName: activeServing.doctor_name,
                        departmentName: activeServing.department_name,
                        appointmentDate: activeServing.appointment_date,
                        appointmentTime: activeServing.appointment_time,
                      })}>
                        <Printer className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-teal-200 bg-white/70 py-14 text-center text-sm text-slate-500">
                    No active consultation right now.<br />Click <strong>Call Next</strong> to start!
                  </div>
                )}

                {queue.completed.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase text-slate-500">
                      Completed Today ({queue.completed.length})
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {queue.completed.map((c) => (
                        <Badge key={c.id} variant="outline" className="border-emerald-200 bg-emerald-50 text-xs text-emerald-700">
                          {c.token_label || c.patient_name.split(" ")[0]}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* WAITING + SCHEDULED */}
            <div className="space-y-4 lg:col-span-7">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Clock className="h-4 w-4 text-amber-500" />
                    Waiting Queue ({queue.waiting.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {queue.waiting.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">Queue is empty.</p>
                  ) : (
                    queue.waiting.map((item) => (
                      <div
                        key={item.id}
                        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 ${
                          isEmrg(item)
                            ? "border-rose-300 bg-rose-50/70"
                            : "border-slate-200 bg-white"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`inline-flex h-10 min-w-[60px] items-center justify-center rounded-xl px-2 text-sm font-black ${
                              isEmrg(item)
                                ? "bg-rose-600 text-white"
                                : "bg-amber-100 text-amber-900"
                            }`}
                          >
                            {item.token_label || `T-${item.token_number}`}
                          </span>
                          <div>
                            <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                              {item.patient_name}
                              {isEmrg(item) ? (
                                <Badge className="h-4 bg-rose-600 px-1.5 text-[9px] uppercase text-white hover:bg-rose-600">
                                  Emergency
                                </Badge>
                              ) : null}
                            </p>
                            <p className="text-xs text-slate-500">
                              {item.doctor_name} · {item.appointment_time.slice(0, 5)}
                              {item.uhid ? ` · ${item.uhid}` : ""}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {canOpenConsult ? (
                            <Button type="button" size="sm" variant="outline" onClick={() => { setConsultApptId(item.id); setConsultOpen(true); }} className="h-8 gap-1 border-teal-200 text-xs text-teal-700 hover:bg-teal-50">
                              <Stethoscope className="h-3.5 w-3.5" /> Vitals
                            </Button>
                          ) : null}
                          {canManageQueue ? (
                            <Button type="button" size="sm" disabled={busyId === item.id} onClick={() => void handleStatus(item, "in_consultation")} className="h-8 gap-1 bg-teal-600 text-xs text-white hover:bg-teal-700">
                              Call In
                            </Button>
                          ) : null}
                          <Button type="button" size="icon" variant="outline" className="h-8 w-8" title="Print Token Slip" onClick={() => printTokenSlip({
                            clinicName: item.clinic_name,
                            tokenLabel: item.token_label || `T-${item.token_number}`,
                            patientName: item.patient_name,
                            uhid: item.uhid,
                            patientCode: item.patient_code,
                            doctorName: item.doctor_name,
                            departmentName: item.department_name,
                            appointmentDate: item.appointment_date,
                            appointmentTime: item.appointment_time,
                          })}>
                            <Printer className="h-3.5 w-3.5" />
                          </Button>
                          {canManageQueue ? (
                            <Button type="button" size="icon" variant="ghost" className="h-8 w-8 text-rose-600 hover:bg-rose-50" title="No Show" onClick={() => void handleStatus(item, "no_show")}>
                              <UserX className="h-3.5 w-3.5" />
                            </Button>
                          ) : null}
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <UserCheck className="h-4 w-4 text-sky-600" />
                    Scheduled — Pending Check-In ({queue.scheduled.length})
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {queue.scheduled.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">No pending check-ins for {date}.</p>
                  ) : (
                    queue.scheduled.map((item) => (
                      <div
                        key={item.id}
                        className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 ${
                          isEmrg(item)
                            ? "border-rose-300 bg-rose-50/70"
                            : "border-slate-200 bg-slate-50/50"
                        }`}
                      >
                        <div>
                          <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                            {item.patient_name}
                            {isEmrg(item) ? (
                              <Badge className="h-4 bg-rose-600 px-1.5 text-[9px] uppercase text-white hover:bg-rose-600">
                                Emergency
                              </Badge>
                            ) : null}
                          </p>
                          <p className="text-xs text-slate-500">
                            {item.doctor_name} · Slot {item.appointment_time.slice(0, 5)}
                            {item.consultation_type_name ? ` · ${item.consultation_type_name}` : ""}
                          </p>
                        </div>
                        {canCheckIn ? (
                          <Button type="button" size="sm" disabled={busyId === item.id} onClick={() => void handleCheckIn(item)} className="h-8 gap-1 bg-sky-600 text-xs text-white hover:bg-sky-700">
                            {busyId === item.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Ticket className="h-3.5 w-3.5" />}
                            Check In
                          </Button>
                        ) : null}
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
      <OpdConsultationDialog
        open={consultOpen}
        onOpenChange={setConsultOpen}
        appointmentId={consultApptId}
        onSaved={() => void loadQueue(true)}
      />
    </DashboardLayout>
  );
}
