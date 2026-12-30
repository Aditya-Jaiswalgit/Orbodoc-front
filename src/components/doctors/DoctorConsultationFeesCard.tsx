import { useCallback, useEffect, useState } from "react";
import { Loader2, RotateCcw, Save, Stethoscope } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  masterDataService,
  type DoctorConsultationFeeItem,
} from "@/services/api/masterDataService";

interface DoctorConsultationFeesCardProps {
  doctorId: string | number;
  clinicId?: string | number | null;
  baseFee?: number | string | null;
}

export function DoctorConsultationFeesCard({
  doctorId,
  clinicId,
  baseFee,
}: DoctorConsultationFeesCardProps) {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [hasCustom, setHasCustom] = useState(false);
  const [serverBaseFee, setServerBaseFee] = useState<number>(0);
  const [rows, setRows] = useState<DoctorConsultationFeeItem[]>([]);

  const load = useCallback(async () => {
    if (!doctorId) return;
    try {
      setLoading(true);
      const res = await masterDataService.getDoctorConsultationFees({
        doctorId,
        clinicId,
        includeDisabled: true,
      });
      setRows(Array.isArray(res?.items) ? res.items : []);
      setHasCustom(Boolean(res?.has_custom_config));
      setServerBaseFee(Number(res?.base_fee || 0));
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [clinicId, doctorId]);

  useEffect(() => {
    void load();
  }, [load]);

  const updateRow = (
    ctId: number,
    patch: Partial<DoctorConsultationFeeItem>,
  ) => {
    setRows((prev) =>
      prev.map((r) => (r.consultation_type_id === ctId ? { ...r, ...patch } : r)),
    );
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const res = await masterDataService.saveDoctorConsultationFees(doctorId, {
        clinic_id: clinicId || null,
        items: rows.map((r) => ({
          consultation_type_id: r.consultation_type_id,
          fee: Number(r.fee || 0),
          duration_min: r.duration_min ? Number(r.duration_min) : null,
          validity_days:
            r.validity_days === null || r.validity_days === undefined
              ? null
              : Number(r.validity_days),
          is_enabled: Boolean(r.is_enabled),
        })),
      });
      setRows(Array.isArray(res?.items) ? res.items : []);
      setHasCustom(Boolean(res?.has_custom_config));
      toast.success("Doctor consultation types & fees saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save fee rules");
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    try {
      setSaving(true);
      const res = await masterDataService.saveDoctorConsultationFees(doctorId, {
        clinic_id: clinicId || null,
        reset_to_default: true,
      });
      setRows(Array.isArray(res?.items) ? res.items : []);
      setHasCustom(Boolean(res?.has_custom_config));
      toast.success("Reset to facility default rules");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to reset");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="rounded-xl border bg-white p-4 shadow-sm sm:rounded-2xl sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 font-semibold text-slate-900">
            <Stethoscope className="h-4 w-4 text-teal-600" />
            Consultation Types &amp; Fees
            <Badge
              variant="outline"
              className={
                hasCustom
                  ? "border-teal-200 bg-teal-50 text-[10px] text-teal-700"
                  : "border-slate-200 bg-slate-50 text-[10px] text-slate-600"
              }
            >
              {hasCustom ? "Custom" : "Using Defaults"}
            </Badge>
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Base fee: ₹{Number(baseFee ?? serverBaseFee ?? 0).toLocaleString("en-IN")} · Customize which visit types &amp; rates apply for this doctor.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {hasCustom && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={saving || loading}
              onClick={() => void handleReset()}
              className="h-8 gap-1 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            disabled={saving || loading || rows.length === 0}
            onClick={() => void handleSave()}
            className="h-8 gap-1 bg-teal-600 text-xs text-white hover:bg-teal-700"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save Fees
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-6 text-xs text-slate-500">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-teal-600" />
          Loading consultation types...
        </div>
      ) : rows.length === 0 ? (
        <p className="py-4 text-center text-xs text-slate-500">
          No consultation types configured. Add them under Master Data.
        </p>
      ) : (
        <div className="space-y-2">
          {rows.map((row) => (
            <div
              key={row.consultation_type_id}
              className={`grid grid-cols-12 items-center gap-2 rounded-lg border px-2.5 py-2 transition ${
                row.is_enabled ? "border-slate-200 bg-white" : "border-slate-100 bg-slate-50 opacity-65"
              }`}
            >
              <div className="col-span-5 flex items-center gap-2 min-w-0">
                <Checkbox
                  checked={row.is_enabled}
                  onCheckedChange={(checked) =>
                    updateRow(row.consultation_type_id, { is_enabled: Boolean(checked) })
                  }
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-slate-800">{row.name}</p>
                  <p className="text-[10px] text-slate-400">
                    {row.fee_type === "fixed"
                      ? `Default ₹${row.fee_value}`
                      : `Default ${row.fee_value}%`}
                  </p>
                </div>
              </div>
              <div className="col-span-3">
                <div className="relative">
                  <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[11px] text-slate-400">
                    ₹
                  </span>
                  <Input
                    type="number"
                    min="0"
                    disabled={!row.is_enabled}
                    value={row.fee}
                    onChange={(e) =>
                      updateRow(row.consultation_type_id, {
                        fee: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="h-8 pl-5 pr-2 text-xs"
                    aria-label={`${row.name} fee`}
                  />
                </div>
              </div>
              <div className="col-span-2">
                <Input
                  type="number"
                  min="5"
                  disabled={!row.is_enabled}
                  value={row.duration_min}
                  onChange={(e) =>
                    updateRow(row.consultation_type_id, {
                      duration_min: Math.max(5, Number(e.target.value) || 15),
                    })
                  }
                  placeholder="min"
                  title="Duration (minutes)"
                  className="h-8 px-2 text-xs"
                />
              </div>
              <div className="col-span-2">
                <Input
                  type="number"
                  min="0"
                  disabled={!row.is_enabled}
                  value={row.validity_days ?? ""}
                  onChange={(e) =>
                    updateRow(row.consultation_type_id, {
                      validity_days:
                        e.target.value === "" ? null : Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  placeholder="days"
                  title="Validity (days)"
                  className="h-8 px-2 text-xs"
                />
              </div>
            </div>
          ))}
          <div className="grid grid-cols-12 gap-2 px-2.5 text-[10px] text-slate-400">
            <span className="col-span-5">Visit Type</span>
            <span className="col-span-3">Fee (₹)</span>
            <span className="col-span-2">Min</span>
            <span className="col-span-2">Days</span>
          </div>
        </div>
      )}
    </section>
  );
}
