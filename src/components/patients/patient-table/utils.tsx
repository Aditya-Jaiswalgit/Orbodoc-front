import { Badge } from "@/components/ui/badge";

import type { Patient } from "@/components/patients/patient-table/types";

export const formatDate = (dateString: string | null | undefined): string => {
  if (!dateString || typeof dateString !== "string" || dateString.trim() === "") {
    return "-";
  }

  try {
    if (dateString.includes("/") || dateString.match(/^\d{1,2}-\d{1,2}-\d{4}$/)) {
      return dateString;
    }

    const date = new Date(dateString);
    if (isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "-";
  }
};

export const renderCellContent = (patient: Patient, column: keyof Patient) => {
  const value = patient[column];
  if (value === null || value === undefined) return "-";
  const stringValue = String(value).trim();
  if (stringValue === "") return "-";

  switch (column) {
    case "dateOfBirth":
    case "registrationDate":
    case "lastVisit":
      return formatDate(stringValue);
    case "status":
      return (
        <Badge
          variant={stringValue === "Active" ? "default" : "secondary"}
          className="cursor-pointer"
        >
          {stringValue}
        </Badge>
      );
    default:
      return stringValue;
  }
};

export const sortPatients = (
  patients: Patient[],
  sortColumn: keyof Patient,
  sortDirection: "asc" | "desc",
) =>
  [...patients].sort((first, second) => {
    const firstValue = first[sortColumn];
    const secondValue = second[sortColumn];
    if (firstValue === null || firstValue === undefined) return 1;
    if (secondValue === null || secondValue === undefined) return -1;
    const comparison = String(firstValue).localeCompare(String(secondValue));
    return sortDirection === "asc" ? comparison : -comparison;
  });
