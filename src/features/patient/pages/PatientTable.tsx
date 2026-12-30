import { PatientDesktopTable } from "@/features/patient/components/PatientDesktopTable";
import { PatientMobileCards } from "@/features/patient/components/PatientMobileCards";
import type { PatientColumnVisibility, PatientForTable } from "@/features/patient/types";

interface PatientTableProps {
  patients: PatientForTable[];
  onView: (patient: PatientForTable) => void;
  onEdit: (patient: PatientForTable) => void;
  onDelete: (patient: PatientForTable) => void;
  onBookAppointment: (patient: PatientForTable) => void;
  onMedicalHistory: (patient: PatientForTable) => void;
  onConsultation: (patient: PatientForTable) => void;
  onPrescription: (patient: PatientForTable) => void;
  onReferPatient: (patient: PatientForTable) => void;
  onStatusChange: (patient: PatientForTable, newStatus: "Active" | "Inactive") => void;
  columnVisibility: PatientColumnVisibility;
}

const formatDateOnly = (value?: string) => {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("en-US");
};

export function PatientTable({
  patients,
  onView,
  onEdit,
  onDelete: _onDelete,
  onBookAppointment,
  onMedicalHistory,
  onConsultation,
  onPrescription,
  onReferPatient,
  onStatusChange,
  columnVisibility,
}: PatientTableProps) {
  const actions = { onView, onEdit, onBookAppointment, onMedicalHistory, onConsultation, onPrescription, onReferPatient };

  return (
    <>
      <PatientMobileCards patients={patients} columnVisibility={columnVisibility} formatDateOnly={formatDateOnly} onStatusChange={onStatusChange} {...actions} />
      <PatientDesktopTable
        patients={patients}
        columnVisibility={columnVisibility}
        formatDateOnly={formatDateOnly}
        onStatusChange={onStatusChange}
        {...actions}
      />
    </>
  );
}
