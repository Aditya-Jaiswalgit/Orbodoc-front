import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Download, UserPlus, Users } from "lucide-react";
import type { ClinicOption } from "@/features/patient/types";

interface PatientPageHeaderProps {
  clinics: ClinicOption[];
  selectedClinicId: string;
  showClinicSelector: boolean;
  showAddPatient: boolean;
  onClinicChange: (clinicId: string) => void;
  onAddPatient: () => void;
  onExport: () => void;
}

export const PatientPageHeader = ({
  clinics,
  selectedClinicId,
  showClinicSelector,
  showAddPatient,
  onClinicChange,
  onAddPatient,
  onExport,
}: PatientPageHeaderProps) => (
  <div className="flex min-w-0 flex-col gap-3 sm:gap-4 lg:flex-row lg:items-center lg:justify-between">
    <div className="min-w-0">
      <h1 className="flex items-center gap-2 text-xl font-bold text-foreground sm:text-2xl">
        <Users className="w-6 h-6" />
        Patient Management
      </h1>
      <p className="text-sm text-muted-foreground sm:text-base">Manage patient records and medical history</p>
    </div>
    <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap lg:justify-end">
      {showClinicSelector && (
        <Select value={selectedClinicId || undefined} onValueChange={onClinicChange}>
          <SelectTrigger className="clinic-select-trigger col-span-2 sm:col-span-1 sm:min-w-[280px]">
            <SelectValue placeholder="Select clinic" />
          </SelectTrigger>
          <SelectContent>
            {clinics.map((clinic) => (
              <SelectItem key={clinic.id} value={clinic.id}>
                {clinic.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {showAddPatient ? (
        <Button onClick={onAddPatient} className="min-w-0 gap-2 px-3 sm:px-4">
          <UserPlus className="w-4 h-4" />
          Add Patient
        </Button>
      ) : null}
      <Button variant="outline" onClick={onExport} className="min-w-0 gap-2 px-3 sm:px-4">
        <Download className="w-4 h-4" />
        Export
      </Button>
    </div>
  </div>
);
