import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users } from "lucide-react";
import { PatientTable } from "@/features/patient/pages/PatientTable";
import { PatientPagination } from "./PatientPagination";
import type { PatientColumnVisibility, PatientForTable } from "@/features/patient/types";
import { TableLoadingState } from "@/components/loading/BrandedLoaders";

interface PatientTableSectionProps {
  patients: PatientForTable[];
  loading: boolean;
  accessDenied: boolean;
  columnVisibility: PatientColumnVisibility;
  pagination: { currentPage: number; totalPages: number; totalItems: number; limit: number };
  onView: (patient: PatientForTable) => void;
  onEdit: (patient: PatientForTable) => void;
  onDelete: (patient: PatientForTable) => void;
  onBookAppointment: (patient: PatientForTable) => void;
  onMedicalHistory: (patient: PatientForTable) => void;
  onConsultation: (patient: PatientForTable) => void;
  onPrescription: (patient: PatientForTable) => void;
  onReferPatient: (patient: PatientForTable) => void;
  onStatusChange: (patient: PatientForTable, newStatus: "Active" | "Inactive") => void;
  onLimitChange: (limit: number) => void;
  onPageChange: (page: number) => void;
}

export const PatientTableSection = ({
  patients,
  loading,
  accessDenied,
  columnVisibility,
  pagination,
  onLimitChange,
  onPageChange,
  ...patientActions
}: PatientTableSectionProps) => (
  <Card>
    <CardHeader className="p-3 pb-2 sm:p-6 sm:pb-3">
      <CardTitle className="text-lg flex items-center gap-2">
        <Users className="w-5 h-5" />
        Patients ({patients.length})
      </CardTitle>
    </CardHeader>
    <CardContent className="p-3 pt-0 sm:p-6 sm:pt-0">
      {loading ? (
        <TableLoadingState label="Loading patients..." />
      ) : accessDenied ? (
        <div className="flex items-center justify-center py-12">
          <p className="text-muted-foreground">You do not have permission to view patients.</p>
        </div>
      ) : patients.length === 0 ? (
        <div className="flex items-center justify-center py-12">
          <p className="text-muted-foreground">No patients found</p>
        </div>
      ) : (
        <>
          <PatientTable patients={patients} columnVisibility={columnVisibility} {...patientActions} />
          <PatientPagination
            currentPage={pagination.currentPage}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            limit={pagination.limit}
            loading={loading}
            onLimitChange={onLimitChange}
            onPageChange={onPageChange}
          />
        </>
      )}
    </CardContent>
  </Card>
);
