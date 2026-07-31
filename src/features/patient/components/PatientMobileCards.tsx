import type { PatientColumnVisibility, PatientForTable } from "@/features/patient/types";
import { PatientActionHandlers, PatientTableActions } from "./PatientTableActions";
import { PatientStatusToggle } from "./PatientStatusToggle";

interface PatientMobileCardsProps extends PatientActionHandlers {
  patients: PatientForTable[];
  columnVisibility: PatientColumnVisibility;
  formatDateOnly: (value?: string) => string;
  onStatusChange: (patient: PatientForTable, newStatus: "Active" | "Inactive") => void;
}

export const PatientMobileCards = ({
  patients,
  columnVisibility,
  formatDateOnly,
  onStatusChange,
  ...actions
}: PatientMobileCardsProps) => (
  <div className="space-y-3 md:hidden">
    {patients.map((patient) => (
      <div key={patient.id} className="rounded-lg border bg-card p-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {columnVisibility.fullName && <p className="truncate text-sm font-semibold">{patient.firstName}</p>}
            {columnVisibility.patientCode && <p className="truncate text-xs text-muted-foreground">{patient.patientCode}</p>}
          </div>
          {columnVisibility.actions && <PatientTableActions patient={patient} {...actions} />}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          {columnVisibility.email && <><div className="text-muted-foreground">Email</div><div className="break-all text-right">{patient.email || "-"}</div></>}
          {columnVisibility.phone && <><div className="text-muted-foreground">Phone</div><div className="text-right">{patient.phone || "-"}</div></>}
          {columnVisibility.gender && <><div className="text-muted-foreground">Gender</div><div className="text-right">{patient.gender || "-"}</div></>}
          {columnVisibility.dateOfBirth && <><div className="text-muted-foreground">Date of Birth</div><div className="text-right">{formatDateOnly(patient.dateOfBirth)}</div></>}
          {columnVisibility.age && <><div className="text-muted-foreground">Age</div><div className="text-right">{patient.dateOfBirth ? new Date().getFullYear() - new Date(patient.dateOfBirth).getFullYear() : "-"}</div></>}
          {columnVisibility.bloodGroup && <><div className="text-muted-foreground">Blood Group</div><div className="text-right">{patient.bloodGroup || "-"}</div></>}
          {columnVisibility.address && <><div className="text-muted-foreground">Address</div><div className="break-words text-right">{patient.address || "-"}</div></>}
          {columnVisibility.city && <><div className="text-muted-foreground">City</div><div className="text-right">{patient.city || "-"}</div></>}
          {columnVisibility.state && <><div className="text-muted-foreground">State</div><div className="text-right">{patient.state || "-"}</div></>}
          {columnVisibility.emergencyContact && <><div className="text-muted-foreground">Emergency Contact</div><div className="text-right">{patient.emergencyContact || "-"}</div></>}
          {columnVisibility.emergencyContactName && <><div className="text-muted-foreground">Emergency Name</div><div className="text-right">{patient.emergencyContactName || "-"}</div></>}
          {columnVisibility.registrationDate && <><div className="text-muted-foreground">Registered On</div><div className="text-right">{patient.registrationDate || "-"}</div></>}
          {columnVisibility.status && <><div className="text-muted-foreground">Status</div><div className="text-right"><PatientStatusToggle patient={patient} compact onStatusChange={onStatusChange} /></div></>}
        </div>
      </div>
    ))}
  </div>
);
