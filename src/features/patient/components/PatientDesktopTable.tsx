import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { PatientColumnVisibility, PatientForTable } from "@/features/patient/types";
import { PatientActionHandlers, PatientTableActions } from "./PatientTableActions";
import { PatientStatusToggle } from "./PatientStatusToggle";

interface PatientDesktopTableProps extends PatientActionHandlers {
  patients: PatientForTable[];
  columnVisibility: PatientColumnVisibility;
  formatDateOnly: (value?: string) => string;
  onStatusChange: (patient: PatientForTable, newStatus: "Active" | "Inactive") => void;
}

const getAge = (dateOfBirth: string) =>
  dateOfBirth ? new Date().getFullYear() - new Date(dateOfBirth).getFullYear() : "-";

export const PatientDesktopTable = ({
  patients,
  columnVisibility,
  formatDateOnly,
  onStatusChange,
  ...actions
}: PatientDesktopTableProps) => (
  <div className="hidden rounded-lg border overflow-x-auto md:block">
    <Table>
      <TableHeader>
        <TableRow>
          {columnVisibility.patientCode && <TableHead>Patient Code</TableHead>}
          {columnVisibility.fullName && <TableHead>Full Name</TableHead>}
          {columnVisibility.email && <TableHead>Email</TableHead>}
          {columnVisibility.phone && <TableHead>Phone</TableHead>}
          {columnVisibility.gender && <TableHead>Gender</TableHead>}
          {columnVisibility.dateOfBirth && <TableHead>Date of Birth</TableHead>}
          {columnVisibility.age && <TableHead>Age</TableHead>}
          {columnVisibility.bloodGroup && <TableHead>Blood Group</TableHead>}
          {columnVisibility.address && <TableHead>Address</TableHead>}
          {columnVisibility.city && <TableHead>City</TableHead>}
          {columnVisibility.state && <TableHead>State</TableHead>}
          {columnVisibility.emergencyContact && <TableHead>Emergency Contact</TableHead>}
          {columnVisibility.emergencyContactName && <TableHead>Emergency Name</TableHead>}
          {columnVisibility.registrationDate && <TableHead>Registered On</TableHead>}
          {columnVisibility.status && <TableHead>Status</TableHead>}
          {columnVisibility.actions && <TableHead className="w-[100px]">Actions</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {patients.map((patient) => (
          <TableRow key={patient.id}>
            {columnVisibility.patientCode && (
              <TableCell className="font-medium">
                <div>{patient.patientCode}</div>
                {patient.uhid && (
                  <div className="text-[11px] font-normal text-teal-700">{patient.uhid}</div>
                )}
              </TableCell>
            )}
            {columnVisibility.fullName && <TableCell>{patient.firstName}</TableCell>}
            {columnVisibility.email && <TableCell>{patient.email}</TableCell>}
            {columnVisibility.phone && <TableCell>{patient.phone}</TableCell>}
            {columnVisibility.gender && <TableCell>{patient.gender}</TableCell>}
            {columnVisibility.dateOfBirth && <TableCell>{formatDateOnly(patient.dateOfBirth)}</TableCell>}
            {columnVisibility.age && <TableCell>{getAge(patient.dateOfBirth)}</TableCell>}
            {columnVisibility.bloodGroup && <TableCell>{patient.bloodGroup || "N/A"}</TableCell>}
            {columnVisibility.address && <TableCell>{patient.address || "-"}</TableCell>}
            {columnVisibility.city && <TableCell>{patient.city || "-"}</TableCell>}
            {columnVisibility.state && <TableCell>{patient.state || "-"}</TableCell>}
            {columnVisibility.emergencyContact && <TableCell>{patient.emergencyContact || "N/A"}</TableCell>}
            {columnVisibility.emergencyContactName && <TableCell>{patient.emergencyContactName || "N/A"}</TableCell>}
            {columnVisibility.registrationDate && <TableCell>{patient.registrationDate}</TableCell>}
            {columnVisibility.status && (
              <TableCell>
                <PatientStatusToggle patient={patient} onStatusChange={onStatusChange} />
              </TableCell>
            )}
            {columnVisibility.actions && <TableCell>
              <PatientTableActions patient={patient} {...actions} />
            </TableCell>}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </div>
);
