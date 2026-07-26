import type { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  ColumnMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PatientFilters } from "@/components/patients/PatientFilters";
import { Columns3 } from "lucide-react";
import type { PatientColumnVisibility } from "@/features/patient/types";

interface PatientFiltersPanelProps {
  searchQuery: string;
  selectedGender: string;
  selectedBloodGroup: string;
  selectedStatus: string;
  dateRange: DateRange | undefined;
  columnVisibility: PatientColumnVisibility;
  onSearchChange: (value: string) => void;
  onGenderChange: (value: string) => void;
  onBloodGroupChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onDateRangeChange: (value: DateRange | undefined) => void;
  onClearFilters: () => void;
  onToggleColumn: (column: keyof PatientColumnVisibility) => void;
}

const columnLabels: Array<[keyof PatientColumnVisibility, string]> = [
  ["patientCode", "Patient Code"],
  ["fullName", "Full Name"],
  ["email", "Email"],
  ["phone", "Phone"],
  ["gender", "Gender"],
  ["dateOfBirth", "Date of Birth"],
  ["age", "Age"],
  ["bloodGroup", "Blood Group"],
  ["address", "Address"],
  ["city", "City"],
  ["state", "State"],
  ["emergencyContact", "Emergency Contact"],
  ["emergencyContactName", "Emergency Contact Name"],
  ["registrationDate", "Registration Date"],
  ["status", "Status"],
];

export const PatientFiltersPanel = ({
  searchQuery,
  selectedGender,
  selectedBloodGroup,
  selectedStatus,
  dateRange,
  columnVisibility,
  onSearchChange,
  onGenderChange,
  onBloodGroupChange,
  onStatusChange,
  onDateRangeChange,
  onClearFilters,
  onToggleColumn,
}: PatientFiltersPanelProps) => (
  <Card>
    <CardContent className="relative p-3 sm:p-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="min-w-0 flex-1">
          <PatientFilters
            searchQuery={searchQuery}
            onSearchChange={onSearchChange}
            selectedGender={selectedGender}
            onGenderChange={onGenderChange}
            selectedBloodGroup={selectedBloodGroup}
            onBloodGroupChange={onBloodGroupChange}
            selectedStatus={selectedStatus}
            onStatusChange={onStatusChange}
            dateRange={dateRange}
            onDateRangeChange={onDateRangeChange}
            onClearFilters={onClearFilters}
          />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              className="absolute bottom-3 right-3 h-9 w-auto shrink-0 gap-2 rounded-full px-3 text-sm sm:static sm:h-10 sm:rounded-md sm:px-4 sm:text-base"
              aria-label="Choose visible patient columns"
              title="Columns"
            >
              <Columns3 className="h-4 w-4" />
              <span>Columns</span>
            </Button>
          </DropdownMenuTrigger>
          <ColumnMenuContent>
            <DropdownMenuLabel>Show/Hide Columns</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {columnLabels.map(([key, label]) => (
              <DropdownMenuCheckboxItem
                key={key}
                checked={columnVisibility[key]}
                onCheckedChange={() => onToggleColumn(key)}
              >
                {label}
              </DropdownMenuCheckboxItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem
              checked={columnVisibility.actions}
              onCheckedChange={() => onToggleColumn("actions")}
            >
              Actions
            </DropdownMenuCheckboxItem>
          </ColumnMenuContent>
        </DropdownMenu>
      </div>
    </CardContent>
  </Card>
);
