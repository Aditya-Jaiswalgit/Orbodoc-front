import { UserRound } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SearchInput } from "@/features/doctor/components/prescription/SearchInput";
import type { Patient } from "@/features/doctor/types/prescription";
import { calculateAge } from "@/features/doctor/utils/prescriptionHelpers";
import { InlineLoadingState } from "@/components/loading/BrandedLoaders";

type PatientSearchCardProps = {
  onPatientSelect: (value: string) => void;
  patientLoading: boolean;
  patientSearch: string;
  patientSelectionInput: string;
  patients: Patient[];
  searchChange: (value: string) => void;
  selectedPatient: Patient | null;
  selectedPatientId: string;
};

export function PatientSearchCard({
  onPatientSelect,
  patientLoading,
  patientSearch,
  patientSelectionInput,
  patients,
  searchChange,
  selectedPatient,
  selectedPatientId,
}: PatientSearchCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <UserRound className="h-5 w-5" />
          Patient Search
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <SearchInput
          placeholder="Search by patient name / email / phone"
          value={patientSearch}
          onChange={searchChange}
        />

        <Input
          list="patient-options"
          placeholder="Select patient"
          value={patientSelectionInput}
          onChange={(event) => onPatientSelect(event.target.value)}
        />
        <datalist id="patient-options">
          {patients.map((patient) => (
            <option key={patient.id} value={patient.full_name}>
              {patient.phone}
            </option>
          ))}
        </datalist>

        {patientLoading ? (
          <InlineLoadingState
            icon={<UserRound className="h-4 w-4 text-primary" />}
            label="Loading patients..."
          />
        ) : (
          <div className="space-y-3">
            <div className="rounded-md border p-3 text-sm">
              <p>
                <span className="font-semibold">Patient:</span>{" "}
                {selectedPatient?.full_name || "-"}
              </p>
              <p>
                <span className="font-semibold">Phone:</span>{" "}
                {selectedPatient?.phone || "-"}
              </p>
              <p>
                <span className="font-semibold">Age / Blood Group:</span>{" "}
                {selectedPatient
                  ? `${calculateAge(selectedPatient.date_of_birth)} yrs / ${selectedPatient.blood_group || "-"}`
                  : "-"}
              </p>
            </div>
            <ScrollArea className="h-[150px] pr-2">
              <div className="space-y-2">
                {patients.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No patients found.</p>
                ) : (
                  patients.map((patient) => (
                    <button
                      key={patient.id}
                      type="button"
                      className={`w-full rounded-md border p-2 text-left text-sm transition-colors ${
                        selectedPatientId === patient.id
                          ? "border-primary bg-primary/5"
                          : "hover:bg-muted"
                      }`}
                      onClick={() => onPatientSelect(patient.full_name)}
                    >
                      <p className="font-medium">{patient.full_name}</p>
                      <p className="text-xs text-muted-foreground">{patient.phone}</p>
                    </button>
                  ))
                )}
              </div>
            </ScrollArea>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
