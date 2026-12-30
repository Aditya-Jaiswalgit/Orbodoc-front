import { useEffect, useState } from "react";
import { CalendarDays, Clock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { API_ROOT } from "@/config/api";
import { Button } from "@/components/ui/button";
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

export interface RescheduleTarget {
  id: string | number;
  clinic_id?: string | number | null;
  doctor_id?: string | number | null;
  patient_name?: string | null;
  doctor_name?: string | null;
  appointment_date?: string | null;
  appointment_time?: string | null;
  consultation_mode?: string | null;
}

interface RescheduleAppointmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointment: RescheduleTarget | null;
  onRescheduled: () => void;
}

export function RescheduleAppointmentDialog({
  open,
  onOpenChange,
  appointment,
  onRescheduled,
}: RescheduleAppointmentDialogProps) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");
  const [slots, setSlots] = useState<string[]>([]);
  const [slotNotice, setSlotNotice] = useState("");
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !appointment) return;
    setDate(String(appointment.appointment_date || "").slice(0, 10));
    setTime(String(appointment.appointment_time || "").slice(0, 8));
    setNotes("");
    setSlotNotice("");
  }, [appointment, open]);

  useEffect(() => {
    if (!open || !appointment?.doctor_id || !date) {
      setSlots([]);
      return;
    }
    let cancelled = false;
    const loadSlots = async () => {
      try {
        setLoadingSlots(true);
        setSlotNotice("");
        const token = sessionStorage.getItem("token");
        const qp = new URLSearchParams({
          doctor_id: String(appointment.doctor_id),
          date,
        });
        if (appointment.clinic_id) qp.set("clinic_id", String(appointment.clinic_id));
        if (appointment.consultation_mode) qp.set("consultation_mode", String(appointment.consultation_mode));

        const res = await fetch(`${API_ROOT}/appointments/slots?${qp.toString()}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json().catch(() => ({}));
        if (cancelled) return;
        const data = json?.data || json;
        if (data?.is_on_leave || data?.day_closed) {
          setSlots([]);
          setTime("");
          setSlotNotice(data.message || "Doctor is unavailable on this date.");
          return;
        }
        const free = (Array.isArray(data?.slots) ? data.slots : [])
          .filter((s: any) => s?.available !== false)
          .map((s: any) => String(s?.time || s));
        setSlots(free);
        if (time && !free.includes(time)) setTime(free[0] || "");
      } catch {
        if (!cancelled) setSlotNotice("Unable to load slots right now.");
      } finally {
        if (!cancelled) setLoadingSlots(false);
      }
    };
    void loadSlots();
    return () => {
      cancelled = true;
    };
  }, [appointment?.clinic_id, appointment?.consultation_mode, appointment?.doctor_id, date, open]);

  const handleSave = async () => {
    if (!appointment || !date || !time) {
      toast.error("Please choose a valid date and time slot");
      return;
    }
    try {
      setSaving(true);
      const token = sessionStorage.getItem("token");
      const res = await fetch(`${API_ROOT}/appointments/${encodeURIComponent(String(appointment.id))}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          appointment_date: date,
          appointment_time: time,
          notes: notes.trim() ? `Rescheduled: ${notes.trim()}` : undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json?.success === false) {
        throw new Error(json?.message || "Failed to reschedule");
      }
      toast.success(`Rescheduled to ${date} at ${time.slice(0, 5)}`);
      onOpenChange(false);
      onRescheduled();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to reschedule");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-teal-600" />
            Reschedule Appointment
          </DialogTitle>
          <DialogDescription>
            {appointment ? `${appointment.patient_name || "Patient"} · ${appointment.doctor_name || "Doctor"}` : ""}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-1">
          <div className="space-y-1.5">
            <Label>New Date *</Label>
            <Input
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" /> New Time Slot *
            </Label>
            {loadingSlots ? (
              <div className="flex h-10 items-center gap-2 rounded-md border px-3 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-600" /> Loading available slots...
              </div>
            ) : slotNotice ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                {slotNotice}
              </div>
            ) : (
              <Select value={time} onValueChange={setTime}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose available slot" />
                </SelectTrigger>
                <SelectContent className="max-h-56">
                  {slots.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s.slice(0, 5)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <div className="space-y-1.5">
            <Label>Reason (Optional)</Label>
            <Input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Patient requested morning slot"
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={saving || loadingSlots || !date || !time}
            onClick={() => void handleSave()}
            className="bg-teal-600 text-white hover:bg-teal-700"
          >
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Save Reschedule
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
