import { useMemo, useState } from "react";
import { Activity, ChevronDown, ChevronUp, Stethoscope } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { PatientVitals } from "@/services/api/opdConsultationService";

export interface InlineClinicalFields {
  medical_history_notes: string;
  clinical_examination: string;
  treatment_plan: string;
  doctor_notes: string;
  follow_up_advice: string;
}

interface InlineVitalsAndClinicalPanelProps {
  vitals: PatientVitals;
  onVitalsChange: (next: PatientVitals) => void;
  clinical: InlineClinicalFields;
  onClinicalChange: (next: InlineClinicalFields) => void;
  recordedByName?: string | null;
  canEditVitals?: boolean;
  canEditClinical?: boolean;
}

const toStr = (v: unknown) => (v === null || v === undefined ? "" : String(v));

export function InlineVitalsAndClinicalPanel({
  vitals,
  onVitalsChange,
  clinical,
  onClinicalChange,
  recordedByName,
  canEditVitals = true,
  canEditClinical = true,
}: InlineVitalsAndClinicalPanelProps) {
  const [vitalsOpen, setVitalsOpen] = useState(false);
  const [clinicalOpen, setClinicalOpen] = useState(false);

  const bmi = useMemo(() => {
    const h = Number(vitals.height_cm);
    const w = Number(vitals.weight_kg);
    if (!Number.isFinite(h) || !Number.isFinite(w) || h < 30 || w < 0.5) return null;
    return Math.round((w / ((h / 100) * (h / 100))) * 10) / 10;
  }, [vitals.height_cm, vitals.weight_kg]);

  const vitalsSummary = useMemo(() => {
    const parts: string[] = [];
    if (vitals.bp_systolic && vitals.bp_diastolic) {
      parts.push(`BP ${vitals.bp_systolic}/${vitals.bp_diastolic}`);
    }
    if (vitals.pulse_rate) parts.push(`Pulse ${vitals.pulse_rate}`);
    if (vitals.temperature) parts.push(`${vitals.temperature}°F`);
    if (vitals.spo2) parts.push(`SpO₂ ${vitals.spo2}%`);
    if (vitals.weight_kg) parts.push(`${vitals.weight_kg} kg`);
    if (bmi !== null) parts.push(`BMI ${bmi}`);
    return parts;
  }, [bmi, vitals]);

  const hasClinicalContent = useMemo(
    () =>
      Boolean(
        clinical.medical_history_notes.trim() ||
          clinical.clinical_examination.trim() ||
          clinical.treatment_plan.trim() ||
          clinical.doctor_notes.trim() ||
          clinical.follow_up_advice.trim(),
      ),
    [clinical],
  );

  return (
    <div className="space-y-2.5">
      {/* Compact Collapsible Vitals Strip */}
      <div className="overflow-hidden rounded-xl border border-teal-200/80 bg-teal-50/40">
        <button
          type="button"
          onClick={() => setVitalsOpen((o) => !o)}
          className="flex w-full flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-left transition hover:bg-teal-50/80"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-900">
              <Activity className="h-3.5 w-3.5 text-teal-600" />
              Vitals
            </span>
            {vitalsSummary.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {vitalsSummary.map((p) => (
                  <Badge
                    key={p}
                    variant="outline"
                    className="border-teal-200 bg-white px-2 py-0 text-[11px] font-medium text-teal-800"
                  >
                    {p}
                  </Badge>
                ))}
                {recordedByName ? (
                  <span className="self-center text-[10px] text-slate-500">
                    ({recordedByName})
                  </span>
                ) : null}
              </div>
            ) : (
              <span className="text-[11px] text-slate-500">
                Optional — click to record BP, Pulse, Temp, SpO₂, Weight
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700">
            {vitalsOpen ? "Hide" : vitalsSummary.length > 0 ? "Edit" : "+ Add Vitals"}
            {vitalsOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </span>
        </button>

        {vitalsOpen ? (
          <div className="grid grid-cols-2 gap-2.5 border-t border-teal-100 bg-white p-3 sm:grid-cols-4">
            <div>
              <Label className="text-[10px] text-slate-500">BP Sys (mmHg)</Label>
              <Input
                type="number"
                placeholder="120"
                disabled={!canEditVitals}
                value={toStr(vitals.bp_systolic)}
                onChange={(e) => onVitalsChange({ ...vitals, bp_systolic: e.target.value })}
                className="mt-1 h-8 text-xs"
              />
            </div>
            <div>
              <Label className="text-[10px] text-slate-500">BP Dia (mmHg)</Label>
              <Input
                type="number"
                placeholder="80"
                disabled={!canEditVitals}
                value={toStr(vitals.bp_diastolic)}
                onChange={(e) => onVitalsChange({ ...vitals, bp_diastolic: e.target.value })}
                className="mt-1 h-8 text-xs"
              />
            </div>
            <div>
              <Label className="text-[10px] text-slate-500">Pulse (bpm)</Label>
              <Input
                type="number"
                placeholder="72"
                disabled={!canEditVitals}
                value={toStr(vitals.pulse_rate)}
                onChange={(e) => onVitalsChange({ ...vitals, pulse_rate: e.target.value })}
                className="mt-1 h-8 text-xs"
              />
            </div>
            <div>
              <Label className="text-[10px] text-slate-500">Temp (°F)</Label>
              <Input
                type="number"
                step="0.1"
                placeholder="98.6"
                disabled={!canEditVitals}
                value={toStr(vitals.temperature)}
                onChange={(e) => onVitalsChange({ ...vitals, temperature: e.target.value })}
                className="mt-1 h-8 text-xs"
              />
            </div>
            <div>
              <Label className="text-[10px] text-slate-500">SpO₂ (%)</Label>
              <Input
                type="number"
                placeholder="98"
                disabled={!canEditVitals}
                value={toStr(vitals.spo2)}
                onChange={(e) => onVitalsChange({ ...vitals, spo2: e.target.value })}
                className="mt-1 h-8 text-xs"
              />
            </div>
            <div>
              <Label className="text-[10px] text-slate-500">Resp (/min)</Label>
              <Input
                type="number"
                placeholder="16"
                disabled={!canEditVitals}
                value={toStr(vitals.respiratory_rate)}
                onChange={(e) => onVitalsChange({ ...vitals, respiratory_rate: e.target.value })}
                className="mt-1 h-8 text-xs"
              />
            </div>
            <div>
              <Label className="text-[10px] text-slate-500">Height (cm)</Label>
              <Input
                type="number"
                step="0.1"
                placeholder="170"
                disabled={!canEditVitals}
                value={toStr(vitals.height_cm)}
                onChange={(e) => onVitalsChange({ ...vitals, height_cm: e.target.value })}
                className="mt-1 h-8 text-xs"
              />
            </div>
            <div>
              <Label className="text-[10px] text-slate-500">
                Weight (kg){bmi !== null ? ` · BMI ${bmi}` : ""}
              </Label>
              <Input
                type="number"
                step="0.1"
                placeholder="65"
                disabled={!canEditVitals}
                value={toStr(vitals.weight_kg)}
                onChange={(e) => onVitalsChange({ ...vitals, weight_kg: e.target.value })}
                className="mt-1 h-8 text-xs"
              />
            </div>
          </div>
        ) : null}
      </div>

      {/* Compact Collapsible More Clinical Details Strip */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50/70">
        <button
          type="button"
          onClick={() => setClinicalOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left transition hover:bg-slate-100/80"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
            <Stethoscope className="h-3.5 w-3.5 text-slate-500" />
            More Clinical Details
            {hasClinicalContent ? (
              <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                Added
              </Badge>
            ) : (
              <span className="text-[11px] font-normal text-slate-400">
                History, Exam, Plan, Internal Notes
              </span>
            )}
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600">
            {clinicalOpen ? "Hide" : "Expand"}
            {clinicalOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </span>
        </button>

        {clinicalOpen ? (
          <div className="grid gap-3 border-t border-slate-200 bg-white p-3 sm:grid-cols-2">
            <div>
              <Label className="text-[11px] text-slate-600">Medical History Notes</Label>
              <Textarea
                rows={2}
                disabled={!canEditClinical}
                placeholder="Known conditions, allergies..."
                value={clinical.medical_history_notes}
                onChange={(e) =>
                  onClinicalChange({ ...clinical, medical_history_notes: e.target.value })
                }
                className="mt-1 text-xs"
              />
            </div>
            <div>
              <Label className="text-[11px] text-slate-600">Clinical Examination</Label>
              <Textarea
                rows={2}
                disabled={!canEditClinical}
                placeholder="Examination findings..."
                value={clinical.clinical_examination}
                onChange={(e) =>
                  onClinicalChange({ ...clinical, clinical_examination: e.target.value })
                }
                className="mt-1 text-xs"
              />
            </div>
            <div>
              <Label className="text-[11px] text-slate-600">Treatment Plan</Label>
              <Textarea
                rows={2}
                disabled={!canEditClinical}
                placeholder="Overall care plan..."
                value={clinical.treatment_plan}
                onChange={(e) =>
                  onClinicalChange({ ...clinical, treatment_plan: e.target.value })
                }
                className="mt-1 text-xs"
              />
            </div>
            <div>
              <Label className="text-[11px] text-slate-600">Doctor Internal Notes</Label>
              <Textarea
                rows={2}
                disabled={!canEditClinical}
                placeholder="Private clinical notes..."
                value={clinical.doctor_notes}
                onChange={(e) =>
                  onClinicalChange({ ...clinical, doctor_notes: e.target.value })
                }
                className="mt-1 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <Label className="text-[11px] text-slate-600">Follow-up Advice</Label>
              <Input
                disabled={!canEditClinical}
                placeholder="e.g. Review with CBC report after 5 days"
                value={clinical.follow_up_advice}
                onChange={(e) =>
                  onClinicalChange({ ...clinical, follow_up_advice: e.target.value })
                }
                className="mt-1 h-8 text-xs"
              />
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
