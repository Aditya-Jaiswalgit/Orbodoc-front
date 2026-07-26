import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Patient } from "@/features/doctor/types/prescription";

type PatientSelectorFieldProps = {
  onChange: (value: string) => void;
  patients: Patient[];
  value: string;
};

export function PatientSelectorField({
  onChange,
  patients,
  value,
}: PatientSelectorFieldProps) {
  return (
    <div className="space-y-2">
      <Label>Select Patient *</Label>
      <Input
        list="patient-options-modal"
        placeholder="Choose patient from loaded list"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <datalist id="patient-options-modal">
        {patients.map((patient) => (
          <option key={patient.id} value={patient.full_name}>
            {patient.phone}
          </option>
        ))}
      </datalist>
    </div>
  );
}
