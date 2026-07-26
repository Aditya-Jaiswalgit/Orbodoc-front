import type { PatientForTable } from "@/features/patient/types";
import { PatientActionHandlers, PatientTableActions } from "./PatientTableActions";
import { PatientStatusToggle } from "./PatientStatusToggle";

interface PatientMobileCardsProps extends PatientActionHandlers {
  patients: PatientForTable[];
  formatDateOnly: (value?: string) => string;
  onStatusChange: (patient: PatientForTable, newStatus: "Active" | "Inactive") => void;
}

export const PatientMobileCards = ({
  patients,
  formatDateOnly,
  onStatusChange,
  ...actions
}: PatientMobileCardsProps) => (
  <div className="space-y-3 md:hidden">
    {patients.map((patient) => (
      <div key={patient.id} className="rounded-lg border bg-card p-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{patient.firstName}</p>
            <p className="truncate text-xs text-muted-foreground">{patient.patientCode}</p>
          </div>
          <PatientTableActions patient={patient} {...actions} />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <div className="text-muted-foreground">Phone</div>
          <div className="text-right">{patient.phone || "-"}</div>
          <div className="text-muted-foreground">DOB</div>
          <div className="text-right">{formatDateOnly(patient.dateOfBirth)}</div>
          <div className="text-muted-foreground">Status</div>
          <div className="text-right">
            <PatientStatusToggle patient={patient} compact onStatusChange={onStatusChange} />
          </div>
        </div>
      </div>
    ))}
  </div>
);
