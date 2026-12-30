import { useMemo, useState } from "react";
import {
  addDays,
  format,
  isSameDay,
  parseISO,
  startOfWeek,
  subDays,
} from "date-fns";
import {
  AlertCircle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Stethoscope,
  Ticket,
  Video,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cleanDisplayName } from "@/features/receptionist/book-appointment/utils";

interface DoctorLite {
  id: string | number;
  full_name?: string;
  name?: string;
  specialization?: string;
}

interface CalendarAppointment {
  id: string | number;
  patient_name?: string;
  patient_phone?: string;
  doctor_id?: string | number;
  doctor_name?: string;
  clinic_name?: string;
  appointment_date?: string;
  appointment_time?: string;
  consultation_mode?: string;
  consultation_type_name?: string;
  consultation_type_code?: string;
  token_label?: string | null;
  status?: string;
  queue_status?: string;
  reason?: string;
}

interface DoctorAppointmentCalendarProps {
  appointments: CalendarAppointment[];
  doctors: DoctorLite[];
  canCheckIn?: boolean;
  canReschedule?: boolean;
  canConsult?: boolean;
  canPrescribe?: boolean;
  onCheckIn?: (appt: CalendarAppointment) => void;
  onReschedule?: (appt: CalendarAppointment) => void;
  onOpenConsultation?: (appt: CalendarAppointment) => void;
  onOpenPrescription?: (appt: CalendarAppointment) => void;
}

const getStatusStyle = (status?: string, isEmergency?: boolean) => {
  if (isEmergency) return "border-rose-300 bg-rose-50 hover:bg-rose-100/80 text-rose-950";
  const s = String(status || "").toLowerCase();
  if (s === "complete" || s === "completed") {
    return "border-emerald-200 bg-emerald-50 hover:bg-emerald-100/80 text-emerald-950";
  }
  if (s === "cancel" || s === "cancelled" || s === "canceled") {
    return "border-slate-200 bg-slate-100 text-slate-500 line-through opacity-75";
  }
  return "border-teal-200 bg-teal-50/70 hover:bg-teal-100/70 text-teal-950";
};

const toDateKey = (raw?: string) => String(raw || "").slice(0, 10);
const toTimeSort = (raw?: string) => String(raw || "00:00").slice(0, 5);

export function DoctorAppointmentCalendar({
  appointments,
  doctors,
  canCheckIn,
  canReschedule,
  canConsult,
  canPrescribe,
  onCheckIn,
  onReschedule,
  onOpenConsultation,
  onOpenPrescription,
}: DoctorAppointmentCalendarProps) {
  const [view, setView] = useState<"day" | "week">("day");
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());

  const dateKey = format(anchorDate, "yyyy-MM-dd");
  const weekDays = useMemo(() => {
    const start = startOfWeek(anchorDate, { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [anchorDate]);

  // Build doctor columns (only doctors with appointments OR in passed list)
  const doctorColumns = useMemo(() => {
    const map = new Map<string, { id: string; name: string; spec: string }>();
    doctors.forEach((d) => {
      const id = String(d.id);
      if (!id) return;
      map.set(id, {
        id,
        name: cleanDisplayName(d.full_name || d.name || "") || `Doctor #${id}`,
        spec: d.specialization || "",
      });
    });
    appointments.forEach((a) => {
      const id = String(a.doctor_id || "");
      if (id && !map.has(id)) {
        map.set(id, {
          id,
          name: cleanDisplayName(a.doctor_name || "") || `Doctor #${id}`,
          spec: "",
        });
      }
    });
    const list = Array.from(map.values());
    if (view === "day") {
      // Show doctors who have appointments on anchor date first
      const busyIds = new Set(
        appointments
          .filter((a) => toDateKey(a.appointment_date) === dateKey)
          .map((a) => String(a.doctor_id || "")),
      );
      return [...list].sort((a, b) => Number(busyIds.has(b.id)) - Number(busyIds.has(a.id)));
    }
    return list;
  }, [appointments, dateKey, doctors, view]);

  const dayApptsByDoctor = useMemo(() => {
    const grouped = new Map<string, CalendarAppointment[]>();
    appointments
      .filter((a) => toDateKey(a.appointment_date) === dateKey)
      .forEach((a) => {
        const key = String(a.doctor_id || "unassigned");
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key)!.push(a);
      });
    grouped.forEach((arr) =>
      arr.sort((x, y) => toTimeSort(x.appointment_time).localeCompare(toTimeSort(y.appointment_time))),
    );
    return grouped;
  }, [appointments, dateKey]);

  const weekApptsByDate = useMemo(() => {
    const grouped = new Map<string, CalendarAppointment[]>();
    appointments.forEach((a) => {
      const key = toDateKey(a.appointment_date);
      if (!key) return;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key)!.push(a);
    });
    grouped.forEach((arr) =>
      arr.sort((x, y) => toTimeSort(x.appointment_time).localeCompare(toTimeSort(y.appointment_time))),
    );
    return grouped;
  }, [appointments]);

  const renderCard = (appt: CalendarAppointment, showDoctor = false) => {
    const isEmergency =
      String(appt.consultation_type_code || "").toUpperCase() === "EMRG" ||
      String(appt.consultation_type_name || "").toLowerCase().includes("emergency");
    const isCancelled = ["cancel", "cancelled", "canceled"].includes(
      String(appt.status || "").toLowerCase(),
    );
    const isComplete = ["complete", "completed"].includes(
      String(appt.status || "").toLowerCase(),
    );

    return (
      <Popover key={String(appt.id)}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className={`w-full rounded-xl border p-2.5 text-left transition ${getStatusStyle(appt.status, isEmergency)}`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold">
                <Clock className="h-3 w-3 opacity-70" />
                {toTimeSort(appt.appointment_time)}
              </span>
              <div className="flex items-center gap-1">
                {isEmergency ? (
                  <span className="inline-flex items-center gap-0.5 rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                    <AlertCircle className="h-2.5 w-2.5" /> EMRG
                  </span>
                ) : null}
                {appt.token_label ? (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">
                    {appt.token_label}
                  </span>
                ) : null}
                {String(appt.consultation_mode || "").toLowerCase() === "video" ? (
                  <Video className="h-3 w-3 text-violet-600" />
                ) : null}
              </div>
            </div>
            <p className="mt-1 truncate text-xs font-semibold">
              {cleanDisplayName(appt.patient_name || "") || "Patient"}
            </p>
            {showDoctor && appt.doctor_name ? (
              <p className="truncate text-[11px] opacity-75">
                {cleanDisplayName(appt.doctor_name)}
              </p>
            ) : appt.consultation_type_name ? (
              <p className="truncate text-[10px] opacity-70">{appt.consultation_type_name}</p>
            ) : null}
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-64 space-y-2.5 p-3" align="start">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-slate-900">
                {cleanDisplayName(appt.patient_name || "") || "Patient"}
              </p>
              <Badge variant="outline" className="text-[10px] capitalize">
                {appt.status || "scheduled"}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              {cleanDisplayName(appt.doctor_name || "")} · {toDateKey(appt.appointment_date)} {toTimeSort(appt.appointment_time)}
            </p>
            {appt.reason ? (
              <p className="mt-1 text-xs text-slate-700">{appt.reason}</p>
            ) : null}
          </div>
          {!isCancelled ? (
            <div className="flex flex-wrap gap-1.5 border-t pt-2">
              {canCheckIn && !isComplete && !appt.token_label && onCheckIn ? (
                <Button type="button" size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onCheckIn(appt)}>
                  <Ticket className="h-3 w-3 text-sky-600" /> Check In
                </Button>
              ) : null}
              {canConsult && onOpenConsultation ? (
                <Button type="button" size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onOpenConsultation(appt)}>
                  <Stethoscope className="h-3 w-3 text-teal-600" /> Vitals
                </Button>
              ) : null}
              {canPrescribe && !isComplete && onOpenPrescription ? (
                <Button type="button" size="sm" className="h-7 gap-1 bg-teal-600 text-xs text-white hover:bg-teal-700" onClick={() => onOpenPrescription(appt)}>
                  Rx
                </Button>
              ) : null}
              {canReschedule && !isComplete && onReschedule ? (
                <Button type="button" size="sm" variant="ghost" className="h-7 gap-1 text-xs" onClick={() => onReschedule(appt)}>
                  <CalendarDays className="h-3 w-3" /> Reschedule
                </Button>
              ) : null}
            </div>
          ) : null}
        </PopoverContent>
      </Popover>
    );
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-slate-50/70 p-2.5">
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 bg-white"
            onClick={() => setAnchorDate((d) => subDays(d, view === "day" ? 1 : 7))}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 bg-white text-xs"
            onClick={() => setAnchorDate(new Date())}
          >
            Today
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 bg-white"
            onClick={() => setAnchorDate((d) => addDays(d, view === "day" ? 1 : 7))}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <span className="ml-2 text-sm font-semibold text-slate-900">
            {view === "day"
              ? format(anchorDate, "EEE, dd MMM yyyy")
              : `${format(weekDays[0], "dd MMM")} – ${format(weekDays[6], "dd MMM yyyy")}`}
          </span>
        </div>

        <div className="inline-flex rounded-lg bg-white p-0.5 shadow-sm ring-1 ring-slate-200">
          {(["day", "week"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setView(mode)}
              className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition ${
                view === mode
                  ? "bg-teal-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {mode === "day" ? "Doctor Day View" : "Week View"}
            </button>
          ))}
        </div>
      </div>

      {/* Day View — Columns = Doctors */}
      {view === "day" ? (
        doctorColumns.length === 0 ? (
          <div className="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
            No doctors found for calendar view.
          </div>
        ) : (
          <div className="overflow-x-auto pb-2">
            <div
              className="grid gap-3"
              style={{
                gridTemplateColumns: `repeat(${Math.max(1, Math.min(doctorColumns.length, 4))}, minmax(230px, 1fr))`,
                minWidth: doctorColumns.length > 1 ? `${Math.min(doctorColumns.length, 4) * 240}px` : undefined,
              }}
            >
              {doctorColumns.map((doc) => {
                const list = dayApptsByDoctor.get(doc.id) || [];
                return (
                  <div key={doc.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white">
                    <div className="flex items-center justify-between border-b bg-slate-50/80 px-3.5 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{doc.name}</p>
                        {doc.spec ? <p className="truncate text-[11px] text-slate-500">{doc.spec}</p> : null}
                      </div>
                      <Badge variant="secondary" className="shrink-0 text-[11px]">
                        {list.length}
                      </Badge>
                    </div>
                    <div className="flex-1 space-y-2 p-2.5">
                      {list.length === 0 ? (
                        <p className="py-8 text-center text-xs text-slate-400">No slots booked</p>
                      ) : (
                        list.map((appt) => renderCard(appt, false))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )
      ) : (
        /* Week View — 7 Days Grid */
        <div className="overflow-x-auto pb-2">
          <div className="grid min-w-[840px] grid-cols-7 gap-2">
            {weekDays.map((day) => {
              const key = format(day, "yyyy-MM-dd");
              const list = weekApptsByDate.get(key) || [];
              const todayMatch = isSameDay(day, new Date());
              return (
                <div
                  key={key}
                  className={`flex min-h-[240px] flex-col rounded-xl border bg-white ${
                    todayMatch ? "border-teal-400 ring-1 ring-teal-200" : "border-slate-200"
                  }`}
                >
                  <div
                    className={`flex items-center justify-between border-b px-2.5 py-2 ${
                      todayMatch ? "bg-teal-50" : "bg-slate-50/70"
                    }`}
                  >
                    <div>
                      <p className="text-[10px] font-medium uppercase text-slate-500">
                        {format(day, "EEE")}
                      </p>
                      <p className={`text-sm font-bold ${todayMatch ? "text-teal-700" : "text-slate-900"}`}>
                        {format(day, "dd")}
                      </p>
                    </div>
                    {list.length > 0 ? (
                      <Badge variant="secondary" className="h-5 px-1.5 text-[10px]">
                        {list.length}
                      </Badge>
                    ) : null}
                  </div>
                  <div className="flex-1 space-y-1.5 p-1.5">
                    {list.length === 0 ? (
                      <p className="py-6 text-center text-[10px] text-slate-300">—</p>
                    ) : (
                      list.map((appt) => renderCard(appt, true))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {appointments.length > 0 && view === "day" && (dayApptsByDoctor.size === 0) ? (
        <p className="text-center text-xs text-muted-foreground">
          Showing loaded appointments. Use date filter above or switch to <strong>Week View</strong> if appointments fall on other dates.
        </p>
      ) : null}
    </div>
  );
}

export { parseISO };
