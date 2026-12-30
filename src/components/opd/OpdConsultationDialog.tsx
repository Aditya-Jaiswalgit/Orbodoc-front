import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  CheckCircle2,
  ClipboardPlus,
  FileText,
  History,
  Loader2,
  Save,
  Stethoscope,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { useObjectPermission } from "@/features/permissions/useObjectPermission";
import {
  opdConsultationService,
  type OpdConsultationBundle,
  type PatientConsultationHistory,
  type PatientVitals,
} from "@/services/api/opdConsultationService";

export interface ConsultationPrefillPayload {
  symptoms?: string;
  diagnosis?: string;
  advice?: string;
  follow_up_days?: number | null;
}

interface OpdConsultationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointmentId: number | string | null;
  onSaved?: () => void;
  onOpenPrescription?: (
    appointmentId: string,
    prefill: ConsultationPrefillPayload,
  ) => void;
  onOpenDocuments?: (appointment: OpdConsultationBundle["appointment"]) => void;
}

const emptyVitals: PatientVitals = {
  bp_systolic: "",
  bp_diastolic: "",
  pulse_rate: "",
  temperature: "",
  spo2: "",
  respiratory_rate: "",
  height_cm: "",
  weight_kg: "",
  notes: "",
};

const toStr = (v: unknown) => (v === null || v === undefined ? "" : String(v));

const computeFollowUpDays = (followUpDate?: string, baseDate?: string) => {
  if (!followUpDate) return null;
  const f = new Date(`${followUpDate}T00:00:00Z`);
  const b = new Date(`${(baseDate || new Date().toISOString().slice(0, 10))}T00:00:00Z`);
  if (Number.isNaN(f.getTime()) || Number.isNaN(b.getTime())) return null;
  const diff = Math.round((f.getTime() - b.getTime()) / (24 * 60 * 60 * 1000));
  return diff >= 0 ? diff : null;
};

export function OpdConsultationDialog({
  open,
  onOpenChange,
  appointmentId,
  onSaved,
  onOpenPrescription,
  onOpenDocuments,
}: OpdConsultationDialogProps) {
  const { role } = useAuth();
  const normalizedRole = String(role || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  const isSuperAdmin = normalizedRole === "super_admin";
  const perm = useObjectPermission("opd_consultation");
  const canEditVitals = isSuperAdmin || perm.canAdd || perm.canEdit;
  const canEditConsult =
    isSuperAdmin ||
    normalizedRole === "doctor" ||
    normalizedRole === "clinic_admin" ||
    normalizedRole === "hospital_admin" ||
    perm.canExecute;

  const [tab, setTab] = useState("consult");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingVitals, setSavingVitals] = useState(false);
  const [bundle, setBundle] = useState<OpdConsultationBundle | null>(null);
  const [history, setHistory] = useState<PatientConsultationHistory | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [vitals, setVitals] = useState<PatientVitals>(emptyVitals);
  const [form, setForm] = useState({
    chief_complaints: "",
    medical_history_notes: "",
    clinical_examination: "",
    diagnosis: "",
    treatment_plan: "",
    doctor_notes: "",
    follow_up_date: "",
    follow_up_advice: "",
  });

  const liveBmi = useMemo(() => {
    const h = Number(vitals.height_cm);
    const w = Number(vitals.weight_kg);
    if (!Number.isFinite(h) || !Number.isFinite(w) || h < 30 || w < 0.5) return null;
    return Math.round((w / ((h / 100) * (h / 100))) * 10) / 10;
  }, [vitals.height_cm, vitals.weight_kg]);

  const bmiLabel = useMemo(() => {
    if (liveBmi === null) return "";
    if (liveBmi < 18.5) return "Underweight";
    if (liveBmi < 25) return "Normal";
    if (liveBmi < 30) return "Overweight";
    return "Obese";
  }, [liveBmi]);

  const loadData = useCallback(async () => {
    if (!open || !appointmentId) return;
    try {
      setLoading(true);
      setHistory(null);
      setTab("consult");
      const data = await opdConsultationService.getByAppointment(appointmentId);
      setBundle(data);
      const v = data.vitals;
      setVitals({
        bp_systolic: toStr(v?.bp_systolic),
        bp_diastolic: toStr(v?.bp_diastolic),
        pulse_rate: toStr(v?.pulse_rate),
        temperature: toStr(v?.temperature),
        spo2: toStr(v?.spo2),
        respiratory_rate: toStr(v?.respiratory_rate),
        height_cm: toStr(v?.height_cm),
        weight_kg: toStr(v?.weight_kg),
        notes: toStr(v?.notes),
      });
      const c = data.consultation;
      setForm({
        chief_complaints: toStr(c?.chief_complaints || data.appointment.reason || ""),
        medical_history_notes: toStr(c?.medical_history_notes),
        clinical_examination: toStr(c?.clinical_examination),
        diagnosis: toStr(c?.diagnosis),
        treatment_plan: toStr(c?.treatment_plan),
        doctor_notes: toStr(c?.doctor_notes || data.appointment.notes || ""),
        follow_up_date: toStr(c?.follow_up_date || data.appointment.follow_up_date || ""),
        follow_up_advice: toStr(c?.follow_up_advice),
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load consultation");
    } finally {
      setLoading(false);
    }
  }, [appointmentId, open]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const loadHistory = useCallback(async () => {
    if (!bundle?.appointment?.patient_id || history) return;
    try {
      setHistoryLoading(true);
      const data = await opdConsultationService.getPatientHistory(bundle.appointment.patient_id);
      setHistory(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load visit history");
    } finally {
      setHistoryLoading(false);
    }
  }, [bundle?.appointment?.patient_id, history]);

  useEffect(() => {
    if (tab === "history") void loadHistory();
  }, [loadHistory, tab]);

  const handleSaveVitalsOnly = async () => {
    if (!bundle?.appointment) return;
    try {
      setSavingVitals(true);
      const saved = await opdConsultationService.saveVitals({
        appointment_id: bundle.appointment.id,
        patient_id: bundle.appointment.patient_id,
        clinic_id: bundle.appointment.clinic_id,
        ...vitals,
      });
      setBundle((prev) => (prev ? { ...prev, vitals: saved } : prev));
      toast.success("Vitals saved");
      onSaved?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save vitals");
    } finally {
      setSavingVitals(false);
    }
  };

  const handleSave = async (status: "draft" | "completed", openRxAfter = false) => {
    if (!appointmentId || !bundle?.appointment) return;
    try {
      setSaving(true);
      const res = await opdConsultationService.saveConsultation(appointmentId, {
        ...form,
        status,
        vitals,
      });
      setBundle((prev) =>
        prev
          ? {
              ...prev,
              consultation: res.consultation,
              vitals: res.vitals || prev.vitals,
            }
          : prev,
      );
      toast.success(
        status === "completed" ? "Consultation completed" : "Consultation draft saved",
      );
      onSaved?.();
      if (openRxAfter && onOpenPrescription) {
        const prefill: ConsultationPrefillPayload = {
          symptoms: form.chief_complaints.trim(),
          diagnosis: form.diagnosis.trim(),
          advice: [form.treatment_plan.trim(), form.follow_up_advice.trim()]
            .filter(Boolean)
            .join("\n"),
          follow_up_days: computeFollowUpDays(
            form.follow_up_date,
            bundle.appointment.appointment_date,
          ),
        };
        onOpenChange(false);
        onOpenPrescription(String(appointmentId), prefill);
      } else if (status === "completed") {
        onOpenChange(false);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save consultation");
    } finally {
      setSaving(false);
    }
  };

  const appt = bundle?.appointment;
  const isEmergency = String(appt?.consultation_type_code || "").toUpperCase() === "EMRG";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[92vh] w-[96vw] max-w-4xl flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b bg-gradient-to-r from-teal-50/90 via-white to-cyan-50/60 px-6 py-4">
          <DialogTitle className="flex flex-wrap items-center gap-2 text-lg">
            <Stethoscope className="h-5 w-5 text-teal-600" />
            OPD Consultation
            {appt?.token_label ? (
              <Badge variant="outline" className="border-amber-200 bg-amber-50 text-xs font-bold text-amber-800">
                {appt.token_label}
              </Badge>
            ) : null}
            {isEmergency ? (
              <Badge className="bg-rose-600 text-xs text-white hover:bg-rose-600">
                Emergency
              </Badge>
            ) : appt?.consultation_type_name ? (
              <Badge variant="secondary" className="text-xs">
                {appt.consultation_type_name}
              </Badge>
            ) : null}
            {bundle?.consultation?.status === "completed" ? (
              <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-xs text-emerald-700">
                Completed
              </Badge>
            ) : null}
          </DialogTitle>
          <DialogDescription asChild>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
              {appt ? (
                <>
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                    <User className="h-3.5 w-3.5 text-teal-600" />
                    {appt.patient_name}
                  </span>
                  {appt.uhid ? <span className="font-mono text-teal-700">{appt.uhid}</span> : null}
                  {appt.patient_age || appt.patient_gender || appt.patient_blood_group ? (
                    <span>
                      {[
                        appt.patient_age ? `${appt.patient_age}y` : "",
                        appt.patient_gender || "",
                        appt.patient_blood_group || "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  ) : null}
                  <span>
                    {appt.doctor_name} · {appt.appointment_date} {appt.appointment_time}
                  </span>
                </>
              ) : (
                <span>Loading patient details...</span>
              )}
            </div>
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex flex-1 items-center justify-center py-20 text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-teal-600" />
            Loading consultation workspace...
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-4">
              <Tabs value={tab} onValueChange={setTab} className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <TabsList className="bg-slate-100">
                    <TabsTrigger value="consult" className="gap-1.5 text-xs sm:text-sm">
                      <Activity className="h-3.5 w-3.5" />
                      Vitals &amp; Notes
                    </TabsTrigger>
                    <TabsTrigger value="history" className="gap-1.5 text-xs sm:text-sm">
                      <History className="h-3.5 w-3.5" />
                      Past Visits ({bundle?.previous_visits_count ?? 0})
                    </TabsTrigger>
                  </TabsList>

                  {onOpenDocuments && appt ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onOpenDocuments(appt)}
                      className="h-8 gap-1.5 text-xs"
                    >
                      <FileText className="h-3.5 w-3.5 text-teal-600" />
                      Documents ({bundle?.documents_count ?? 0})
                    </Button>
                  ) : null}
                </div>

                <TabsContent value="consult" className="mt-0 space-y-5">
                  {/* Vitals Panel */}
                  <div className="rounded-2xl border border-teal-100 bg-teal-50/40 p-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Activity className="h-4 w-4 text-teal-700" />
                        <span className="text-sm font-semibold text-teal-950">Patient Vitals</span>
                        {liveBmi !== null ? (
                          <Badge variant="outline" className="border-teal-200 bg-white text-[11px] text-teal-800">
                            BMI: {liveBmi} ({bmiLabel})
                          </Badge>
                        ) : null}
                        {bundle?.vitals?.recorded_by_name ? (
                          <span className="text-[11px] text-slate-500">
                            Recorded by {bundle.vitals.recorded_by_name}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div>
                        <Label className="text-[11px] text-slate-600">BP Systolic (mmHg)</Label>
                        <Input
                          type="number"
                          placeholder="120"
                          disabled={!canEditVitals}
                          value={toStr(vitals.bp_systolic)}
                          onChange={(e) => setVitals((s) => ({ ...s, bp_systolic: e.target.value }))}
                          className="mt-1 h-9 bg-white"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px] text-slate-600">BP Diastolic (mmHg)</Label>
                        <Input
                          type="number"
                          placeholder="80"
                          disabled={!canEditVitals}
                          value={toStr(vitals.bp_diastolic)}
                          onChange={(e) => setVitals((s) => ({ ...s, bp_diastolic: e.target.value }))}
                          className="mt-1 h-9 bg-white"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px] text-slate-600">Pulse (bpm)</Label>
                        <Input
                          type="number"
                          placeholder="72"
                          disabled={!canEditVitals}
                          value={toStr(vitals.pulse_rate)}
                          onChange={(e) => setVitals((s) => ({ ...s, pulse_rate: e.target.value }))}
                          className="mt-1 h-9 bg-white"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px] text-slate-600">Temp (°F)</Label>
                        <Input
                          type="number"
                          step="0.1"
                          placeholder="98.6"
                          disabled={!canEditVitals}
                          value={toStr(vitals.temperature)}
                          onChange={(e) => setVitals((s) => ({ ...s, temperature: e.target.value }))}
                          className="mt-1 h-9 bg-white"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px] text-slate-600">SpO₂ (%)</Label>
                        <Input
                          type="number"
                          placeholder="98"
                          disabled={!canEditVitals}
                          value={toStr(vitals.spo2)}
                          onChange={(e) => setVitals((s) => ({ ...s, spo2: e.target.value }))}
                          className="mt-1 h-9 bg-white"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px] text-slate-600">Resp Rate (/min)</Label>
                        <Input
                          type="number"
                          placeholder="16"
                          disabled={!canEditVitals}
                          value={toStr(vitals.respiratory_rate)}
                          onChange={(e) => setVitals((s) => ({ ...s, respiratory_rate: e.target.value }))}
                          className="mt-1 h-9 bg-white"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px] text-slate-600">Height (cm)</Label>
                        <Input
                          type="number"
                          step="0.1"
                          placeholder="170"
                          disabled={!canEditVitals}
                          value={toStr(vitals.height_cm)}
                          onChange={(e) => setVitals((s) => ({ ...s, height_cm: e.target.value }))}
                          className="mt-1 h-9 bg-white"
                        />
                      </div>
                      <div>
                        <Label className="text-[11px] text-slate-600">Weight (kg)</Label>
                        <Input
                          type="number"
                          step="0.1"
                          placeholder="65"
                          disabled={!canEditVitals}
                          value={toStr(vitals.weight_kg)}
                          onChange={(e) => setVitals((s) => ({ ...s, weight_kg: e.target.value }))}
                          className="mt-1 h-9 bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Clinical Assessment */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Chief Complaints</Label>
                      <Textarea
                        rows={2}
                        disabled={!canEditConsult}
                        placeholder="e.g. Fever since 3 days, mild headache..."
                        value={form.chief_complaints}
                        onChange={(e) => setForm((s) => ({ ...s, chief_complaints: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Medical History Notes</Label>
                      <Textarea
                        rows={2}
                        disabled={!canEditConsult}
                        placeholder="e.g. Known diabetic, hypertension, allergies..."
                        value={form.medical_history_notes}
                        onChange={(e) => setForm((s) => ({ ...s, medical_history_notes: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Clinical Examination</Label>
                      <Textarea
                        rows={2}
                        disabled={!canEditConsult}
                        placeholder="Physical examination findings..."
                        value={form.clinical_examination}
                        onChange={(e) => setForm((s) => ({ ...s, clinical_examination: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Diagnosis</Label>
                      <Textarea
                        rows={2}
                        disabled={!canEditConsult}
                        placeholder="Provisional or final diagnosis..."
                        value={form.diagnosis}
                        onChange={(e) => setForm((s) => ({ ...s, diagnosis: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Treatment Plan / Advice</Label>
                      <Textarea
                        rows={2}
                        disabled={!canEditConsult}
                        placeholder="Diet, rest, investigations recommended..."
                        value={form.treatment_plan}
                        onChange={(e) => setForm((s) => ({ ...s, treatment_plan: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Doctor Internal Notes</Label>
                      <Textarea
                        rows={2}
                        disabled={!canEditConsult}
                        placeholder="Private clinical notes..."
                        value={form.doctor_notes}
                        onChange={(e) => setForm((s) => ({ ...s, doctor_notes: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Follow-up Date</Label>
                      <Input
                        type="date"
                        disabled={!canEditConsult}
                        value={form.follow_up_date}
                        onChange={(e) => setForm((s) => ({ ...s, follow_up_date: e.target.value }))}
                        className="h-9"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Follow-up Advice</Label>
                      <Input
                        disabled={!canEditConsult}
                        placeholder="e.g. Review with CBC report after 5 days"
                        value={form.follow_up_advice}
                        onChange={(e) => setForm((s) => ({ ...s, follow_up_advice: e.target.value }))}
                        className="h-9"
                      />
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="history" className="mt-0 space-y-3">
                  {historyLoading ? (
                    <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
                      <Loader2 className="mr-2 h-4 w-4 animate-spin text-teal-600" /> Loading history...
                    </div>
                  ) : !history || history.consultations.length === 0 ? (
                    <p className="rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
                      No previous OPD consultations recorded for this patient.
                    </p>
                  ) : (
                    history.consultations.map((h) => (
                      <div key={h.id} className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-semibold text-slate-900">
                              {h.appointment_date} · {h.doctor_name}
                            </span>
                            {h.clinic_name ? (
                              <span className="ml-2 text-xs text-slate-500">({h.clinic_name})</span>
                            ) : null}
                          </div>
                          <Badge variant="outline" className="capitalize text-[11px]">
                            {h.status}
                          </Badge>
                        </div>
                        <div className="mt-2 grid gap-1.5 text-xs text-slate-700 sm:grid-cols-2">
                          {h.chief_complaints ? (
                            <p><strong>Complaints:</strong> {h.chief_complaints}</p>
                          ) : null}
                          {h.diagnosis ? (
                            <p><strong>Diagnosis:</strong> {h.diagnosis}</p>
                          ) : null}
                          {h.treatment_plan ? (
                            <p className="sm:col-span-2"><strong>Plan:</strong> {h.treatment_plan}</p>
                          ) : null}
                        </div>
                        {(h.bp_systolic || h.pulse_rate || h.temperature || h.spo2 || h.bmi) ? (
                          <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-teal-800">
                            {h.bp_systolic && h.bp_diastolic ? (
                              <span className="rounded bg-teal-50 px-2 py-0.5">BP {h.bp_systolic}/{h.bp_diastolic}</span>
                            ) : null}
                            {h.pulse_rate ? <span className="rounded bg-teal-50 px-2 py-0.5">Pulse {h.pulse_rate}</span> : null}
                            {h.temperature ? <span className="rounded bg-teal-50 px-2 py-0.5">Temp {h.temperature}°F</span> : null}
                            {h.spo2 ? <span className="rounded bg-teal-50 px-2 py-0.5">SpO₂ {h.spo2}%</span> : null}
                            {h.bmi ? <span className="rounded bg-teal-50 px-2 py-0.5">BMI {h.bmi}</span> : null}
                          </div>
                        ) : null}
                      </div>
                    ))
                  )}
                </TabsContent>
              </Tabs>
            </div>

            {/* Footer */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t bg-slate-50 px-6 py-3">
              <Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>
                Close
              </Button>
              {(canEditConsult || canEditVitals) ? (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={saving || savingVitals}
                    onClick={() =>
                      void (canEditConsult
                        ? handleSave("draft", false)
                        : handleSaveVitalsOnly())
                    }
                    className="gap-1.5"
                  >
                    {(saving || savingVitals) ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    Save
                  </Button>
                  {canEditConsult && onOpenPrescription ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={saving}
                      onClick={() => void handleSave("draft", true)}
                      className="gap-1.5 border-teal-300 bg-teal-50 text-teal-800 hover:bg-teal-100"
                    >
                      <ClipboardPlus className="h-3.5 w-3.5" />
                      Save &amp; Add Rx
                    </Button>
                  ) : null}
                  {canEditConsult ? (
                    <Button
                      type="button"
                      size="sm"
                      disabled={saving}
                      onClick={() => void handleSave("completed", false)}
                      className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                      Complete Consultation
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
