import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CalendarPlus, Edit, Eye, FileText, History, MoreVertical, Share2, Stethoscope } from "lucide-react";
import type { PatientForTable } from "@/features/patient/types";
import { useAuth } from "@/contexts/AuthContext";
import { useObjectPermission } from "@/features/permissions/useObjectPermission";

export interface PatientActionHandlers {
  onView: (patient: PatientForTable) => void;
  onEdit: (patient: PatientForTable) => void;
  onBookAppointment: (patient: PatientForTable) => void;
  onMedicalHistory: (patient: PatientForTable) => void;
  onConsultation: (patient: PatientForTable) => void;
  onPrescription: (patient: PatientForTable) => void;
  onReferPatient: (patient: PatientForTable) => void;
}

interface PatientTableActionsProps extends PatientActionHandlers {
  patient: PatientForTable;
}

const actions = [
  ["View Details", Eye, "onView"],
  ["Edit Patient", Edit, "onEdit"],
  ["Book Appointment", CalendarPlus, "onBookAppointment"],
  ["Consultation", Stethoscope, "onConsultation"],
  ["Prescription", FileText, "onPrescription"],
  ["Medical History", History, "onMedicalHistory"],
  ["Refer Patient", Share2, "onReferPatient"],
] as const;

export const PatientTableActions = ({ patient, ...handlers }: PatientTableActionsProps) => {
  const { role } = useAuth();
  const referralAccess = useObjectPermission("referrals");
  const isPatient = String(role || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_") === "patient";
  const visibleActions = actions.filter(([, , handlerName]) => {
    if (isPatient) {
      return handlerName !== "onBookAppointment" && handlerName !== "onReferPatient";
    }
    if (handlerName === "onReferPatient") {
      return referralAccess.canAdd;
    }
    return true;
  });

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-8 w-8 p-0">
          <MoreVertical className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Actions</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {visibleActions.map(([label, Icon, handlerName]) => (
          <DropdownMenuItem
            key={label}
            onSelect={(event) => {
              event.preventDefault();
              handlers[handlerName](patient);
            }}
          >
            <Icon className="mr-2 h-4 w-4" />
            {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
