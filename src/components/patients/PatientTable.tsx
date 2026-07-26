import { useState } from "react";

import { PatientTableDesktop } from "@/components/patients/patient-table/PatientTableDesktop";
import { PatientTableMobile } from "@/components/patients/patient-table/PatientTableMobile";
import type { PatientTableProps } from "@/components/patients/patient-table/types";
import { sortPatients } from "@/components/patients/patient-table/utils";

export type { Patient } from "@/components/patients/patient-table/types";

export function PatientTable(props: PatientTableProps) {
  const [sortColumn, setSortColumn] = useState<keyof PatientTableProps["patients"][number]>("firstName");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const sortedPatients = sortPatients(props.patients, sortColumn, sortDirection);

  const handleSort = (column: keyof PatientTableProps["patients"][number]) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
      return;
    }
    setSortColumn(column);
    setSortDirection("asc");
  };

  if (props.patients.length === 0) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        <p>No patients found</p>
      </div>
    );
  }

  return (
    <>
      <PatientTableMobile
        patients={sortedPatients}
        onBookAppointment={props.onBookAppointment}
        onConsultation={props.onConsultation}
        onEdit={props.onEdit}
        onLabReports={props.onLabReports}
        onMedicalHistory={props.onMedicalHistory}
        onPrescription={props.onPrescription}
        onStatusChange={props.onStatusChange}
        onView={props.onView}
      />
      <PatientTableDesktop
        patients={sortedPatients}
        onEdit={props.onEdit}
        onSort={handleSort}
        onStatusChange={props.onStatusChange}
        onView={props.onView}
      />
    </>
  );
}
