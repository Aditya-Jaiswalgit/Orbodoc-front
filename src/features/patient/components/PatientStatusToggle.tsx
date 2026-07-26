import type { PatientForTable } from "@/features/patient/types";

interface PatientStatusToggleProps {
  patient: PatientForTable;
  compact?: boolean;
  onStatusChange: (patient: PatientForTable, newStatus: "Active" | "Inactive") => void;
}

export const PatientStatusToggle = ({ patient, compact = false, onStatusChange }: PatientStatusToggleProps) => {
  const isActive = patient.status === "Active";
  const toggleClassName = isActive
    ? "justify-start border-emerald-600 bg-emerald-600"
    : "justify-end border-slate-400 bg-slate-400";

  return (
    <button
      type="button"
      onClick={() => onStatusChange(patient, isActive ? "Inactive" : "Active")}
      className={
        compact
          ? `inline-flex h-6 w-[56px] items-center rounded-full border px-1 transition ${toggleClassName}`
          : "inline-flex items-center gap-2 rounded-md px-1 py-1 transition hover:bg-muted/40"
      }
    >
      <span
        className={
          compact
            ? "h-4 w-4 rounded-full bg-white shadow-sm"
            : `relative inline-flex h-7 w-[62px] items-center rounded-full border px-1 transition ${toggleClassName}`
        }
      >
        {!compact && <span className="h-5 w-5 rounded-full bg-white shadow-sm" />}
      </span>
      {!compact && (
        <span className={`text-xs font-semibold ${isActive ? "text-emerald-700" : "text-slate-600"}`}>
          {patient.status}
        </span>
      )}
    </button>
  );
};
