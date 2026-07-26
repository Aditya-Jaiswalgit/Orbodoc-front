import {
  CheckCircle,
  Edit,
  Eye,
  MoreVertical,
  XCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Patient, PatientTableProps } from "@/components/patients/patient-table/types";
import { renderCellContent } from "@/components/patients/patient-table/utils";

type PatientTableDesktopProps = Pick<
  PatientTableProps,
  "onEdit" | "onStatusChange" | "onView"
> & {
  onSort: (column: keyof Patient) => void;
  patients: Patient[];
};

export function PatientTableDesktop({
  onEdit,
  onSort,
  onStatusChange,
  onView,
  patients,
}: PatientTableDesktopProps) {
  return (
    <div className="hidden overflow-x-auto rounded-lg border md:block">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            {[
              ["patientCode", "Patient Code"],
              ["firstName", "Name"],
              ["email", "Email"],
              ["phone", "Phone"],
              ["dateOfBirth", "DOB"],
              ["bloodGroup", "Blood Group"],
              ["registrationDate", "Registration Date"],
              ["lastVisit", "Last Visit"],
              ["totalVisits", "Visits"],
              ["status", "Status"],
            ].map(([key, label]) => (
              <TableHead
                key={key}
                className={`cursor-pointer hover:bg-muted/50 ${key === "status" ? "" : ""}`}
                onClick={() => onSort(key as keyof Patient)}
              >
                {label}
              </TableHead>
            ))}
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {patients.map((patient) => (
            <TableRow key={patient.id} className="hover:bg-muted/50">
              <TableCell className="font-medium">{patient.patientCode}</TableCell>
              <TableCell>{patient.firstName}</TableCell>
              <TableCell>{renderCellContent(patient, "email")}</TableCell>
              <TableCell>{renderCellContent(patient, "phone")}</TableCell>
              <TableCell>{renderCellContent(patient, "dateOfBirth")}</TableCell>
              <TableCell>{renderCellContent(patient, "bloodGroup")}</TableCell>
              <TableCell>{renderCellContent(patient, "registrationDate")}</TableCell>
              <TableCell>{renderCellContent(patient, "lastVisit")}</TableCell>
              <TableCell>{renderCellContent(patient, "totalVisits")}</TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  {patient.status === "Active" ? (
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-600" />
                  )}
                  <Badge
                    variant={patient.status === "Active" ? "default" : "secondary"}
                    className="cursor-pointer"
                    onClick={() =>
                      onStatusChange(patient, patient.status === "Active" ? "Inactive" : "Active")
                    }
                  >
                    {patient.status}
                  </Badge>
                </div>
              </TableCell>
              <TableCell>
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => onView(patient)} title="View details">
                    <Eye className="h-4 w-4" />
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onEdit(patient)}>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
