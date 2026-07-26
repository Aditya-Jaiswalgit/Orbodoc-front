import {
  Activity,
  Calendar,
  CheckCircle,
  Edit,
  Eye,
  FileText,
  MessageSquare,
  MoreVertical,
  XCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Patient, PatientTableProps } from "@/components/patients/patient-table/types";
import { renderCellContent } from "@/components/patients/patient-table/utils";

type PatientTableMobileProps = Pick<
  PatientTableProps,
  | "onBookAppointment"
  | "onConsultation"
  | "onEdit"
  | "onLabReports"
  | "onMedicalHistory"
  | "onPrescription"
  | "onStatusChange"
  | "onView"
> & {
  patients: Patient[];
};

export function PatientTableMobile({
  onBookAppointment,
  onConsultation,
  onEdit,
  onLabReports,
  onMedicalHistory,
  onPrescription,
  onStatusChange,
  onView,
  patients,
}: PatientTableMobileProps) {
  return (
    <div className="grid w-full grid-cols-1 gap-4 md:hidden">
      {patients.map((patient) => (
        <div key={patient.id} className="w-full space-y-4 rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex min-w-0 items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-semibold">{patient.firstName}</p>
              <p className="mt-1 truncate text-xs text-muted-foreground">{patient.patientCode}</p>
            </div>
            <Badge
              variant={patient.status === "Active" ? "default" : "secondary"}
              className="shrink-0 cursor-pointer"
              onClick={() =>
                onStatusChange(patient, patient.status === "Active" ? "Inactive" : "Active")
              }
            >
              {patient.status}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              ["Phone", renderCellContent(patient, "phone")],
              ["Blood Group", renderCellContent(patient, "bloodGroup")],
              ["DOB", renderCellContent(patient, "dateOfBirth")],
              ["Visits", renderCellContent(patient, "totalVisits")],
              ["Registered", renderCellContent(patient, "registrationDate")],
              ["Last Visit", renderCellContent(patient, "lastVisit")],
            ].map(([label, value]) => (
              <div key={label} className="min-w-0 rounded-lg bg-muted/40 p-3">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="mt-1 truncate font-medium">{value}</p>
              </div>
            ))}
            <div className="col-span-2 min-w-0 rounded-lg bg-muted/40 p-3">
              <p className="text-xs text-muted-foreground">Email</p>
              <p className="mt-1 break-words font-medium">{renderCellContent(patient, "email")}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" className="w-full" onClick={() => onView(patient)}>
              <Eye className="mr-2 h-4 w-4" />
              View
            </Button>
            <Button variant="outline" size="sm" className="w-full" onClick={() => onEdit(patient)}>
              <Edit className="mr-2 h-4 w-4" />
              Edit
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => onBookAppointment(patient)}
            >
              <Calendar className="mr-2 h-4 w-4" />
              Book
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="w-full">
                  <MoreVertical className="mr-2 h-4 w-4" />
                  More
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem onClick={() => onMedicalHistory(patient)}>
                  <FileText className="mr-2 h-4 w-4" />
                  Medical History
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onConsultation(patient)}>
                  <MessageSquare className="mr-2 h-4 w-4" />
                  Consultation
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onPrescription(patient)}>
                  <Activity className="mr-2 h-4 w-4" />
                  Prescription
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onLabReports(patient)}>
                  <FileText className="mr-2 h-4 w-4" />
                  Lab Reports
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() =>
                    onStatusChange(patient, patient.status === "Active" ? "Inactive" : "Active")
                  }
                  className={patient.status === "Active" ? "text-red-600" : "text-green-600"}
                >
                  {patient.status === "Active" ? (
                    <XCircle className="mr-2 h-4 w-4" />
                  ) : (
                    <CheckCircle className="mr-2 h-4 w-4" />
                  )}
                  {patient.status === "Active" ? "Deactivate" : "Activate"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      ))}
    </div>
  );
}
