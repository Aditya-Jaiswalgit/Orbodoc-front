import { useCallback } from "react";
import { toast } from "sonner";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useAuth } from "@/contexts/AuthContext";
import { PatientDialogs } from "@/features/patient/components/PatientDialogs";
import { PatientFiltersPanel } from "@/features/patient/components/PatientFiltersPanel";
import { PatientPageHeader } from "@/features/patient/components/PatientPageHeader";
import { PatientStats } from "@/features/patient/components/PatientStats";
import { PatientTableSection } from "@/features/patient/components/PatientTableSection";
import { usePatientActions } from "@/features/patient/hooks/usePatientActions";
import { usePatientList } from "@/features/patient/hooks/usePatientList";

export default function PatientsPage() {
  const { user, role, activeClinicId } = useAuth();
  const isSuperAdmin = role === "super_admin";
  const isClinicAdmin = role === "clinic_admin";
  const isPatient = String(
    role ||
      (user as { role?: string; roleName?: string; role_name?: string } | null)
        ?.role ||
      (user as { role?: string; roleName?: string; role_name?: string } | null)
        ?.roleName ||
      (user as { role?: string; roleName?: string; role_name?: string } | null)
        ?.role_name ||
      "",
  )
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_") === "patient";
  const userClinicId = String(
    activeClinicId ??
      (user as { activeClinicId?: string | number | null } | null)?.activeClinicId ??
      (user as { clinicId?: string | number | null } | null)?.clinicId ??
      sessionStorage.getItem("activeClinicId") ??
      sessionStorage.getItem("clinic_id") ??
      "",
  ).trim();
  const handleUnauthorized = useCallback(() => {
    toast.error("Session expired. Please log in again.");
    sessionStorage.clear();
    window.location.href = "/login";
  }, []);
  const patientList = usePatientList({ isSuperAdmin, isClinicAdmin, userClinicId, onUnauthorized: handleUnauthorized });
  const patientActions = usePatientActions({
    isSuperAdmin,
    isClinicAdmin,
    userClinicId,
    selectedClinicId: patientList.selectedClinicId,
    clinics: patientList.clinics,
    onUnauthorized: handleUnauthorized,
    onRefreshPatients: patientList.fetchPatients,
  });
  return (
    <DashboardLayout>
      <div className="min-w-0 space-y-4 sm:space-y-6">
        <PatientPageHeader
          clinics={patientList.clinics}
          selectedClinicId={patientList.selectedClinicId}
          showClinicSelector={isSuperAdmin || isClinicAdmin}
          showAddPatient={!isPatient}
          onClinicChange={(value) => {
            patientList.setSelectedClinicId(value);
            patientList.setPagination((prev) => ({ ...prev, currentPage: 1 }));
          }}
          onAddPatient={() => {
            patientActions.setEditPatient(null);
            patientActions.setAddDialogOpen(true);
          }}
          onExport={() => toast.success("Export started", { description: "Patient data is being exported to Excel." })}
        />
        <PatientStats
          totalPatients={patientList.statusCounts.total}
          activeCount={patientList.statusCounts.active}
          inactiveCount={patientList.statusCounts.inactive}
          todayVisitsCount={patientList.statusCounts.today}
          thisWeekCount={patientList.statusCounts.thisWeek}
        />
        <PatientFiltersPanel
          searchQuery={patientList.searchQuery}
          onSearchChange={patientList.setSearchQuery}
          selectedGender={patientList.selectedGender}
          onGenderChange={patientList.setSelectedGender}
          selectedBloodGroup={patientList.selectedBloodGroup}
          onBloodGroupChange={patientList.setSelectedBloodGroup}
          selectedStatus={patientList.selectedStatus}
          onStatusChange={patientList.setSelectedStatus}
          dateRange={patientList.dateRange}
          onDateRangeChange={patientList.setDateRange}
          onClearFilters={patientList.clearFilters}
          columnVisibility={patientList.columnVisibility}
          onToggleColumn={patientList.toggleColumn}
        />
        <PatientTableSection
          patients={patientList.filteredPatients}
          loading={patientList.loading}
          accessDenied={patientList.patientsAccessDenied}
          columnVisibility={patientList.columnVisibility}
          pagination={patientList.pagination}
          onView={patientActions.handleViewPatient}
          onEdit={patientActions.handleEditPatient}
          onDelete={(patient) => {
            patientActions.setSelectedPatient(patient);
            patientActions.setDeleteDialogOpen(true);
          }}
          onBookAppointment={(patient) => {
            patientActions.setSelectedPatient(patient);
            patientActions.setAppointmentDialogOpen(true);
          }}
          onMedicalHistory={(patient) => {
            patientActions.setSelectedPatient(patient);
            patientActions.setMedicalHistoryDialogOpen(true);
          }}
          onConsultation={(patient) => {
            patientActions.setSelectedPatient(patient);
            patientActions.setConsultationDialogOpen(true);
          }}
          onPrescription={(patient) => {
            patientActions.setSelectedPatient(patient);
            patientActions.setPrescriptionDialogOpen(true);
          }}
          onStatusChange={patientActions.handleStatusChange}
          onReferPatient={(patient) => {
            patientActions.setSelectedPatient(patient);
            patientActions.setReferDialogOpen(true);
          }}
          onLimitChange={patientList.handleLimitChange}
          onPageChange={patientList.handlePageChange}
        />
      </div>
      <PatientDialogs
        addDialogOpen={patientActions.addDialogOpen}
        detailsDialogOpen={patientActions.detailsDialogOpen}
        detailsLoading={patientActions.detailsLoading}
        deleteDialogOpen={patientActions.deleteDialogOpen}
        medicalHistoryDialogOpen={patientActions.medicalHistoryDialogOpen}
        appointmentDialogOpen={patientActions.appointmentDialogOpen}
        consultationDialogOpen={patientActions.consultationDialogOpen}
        prescriptionDialogOpen={patientActions.prescriptionDialogOpen}
        labReportsDialogOpen={patientActions.labReportsDialogOpen}
        referDialogOpen={patientActions.referDialogOpen}
        selectedPatient={patientActions.selectedPatient}
        editPatient={patientActions.editPatient}
        billingSummary={patientActions.billingSummary}
        clinicId={(isSuperAdmin || isClinicAdmin ? patientList.selectedClinicId : userClinicId) || null}
        onAddDialogOpenChange={patientActions.setAddDialogOpen}
        onDetailsDialogOpenChange={patientActions.setDetailsDialogOpen}
        onDeleteDialogOpenChange={patientActions.setDeleteDialogOpen}
        onMedicalHistoryDialogOpenChange={patientActions.setMedicalHistoryDialogOpen}
        onAppointmentDialogOpenChange={patientActions.setAppointmentDialogOpen}
        onConsultationDialogOpenChange={patientActions.setConsultationDialogOpen}
        onPrescriptionDialogOpenChange={patientActions.setPrescriptionDialogOpen}
        onLabReportsDialogOpenChange={patientActions.setLabReportsDialogOpen}
        onReferDialogOpenChange={patientActions.setReferDialogOpen}
        onSubmitPatient={patientActions.handleAddPatient}
        onEditPatient={patientActions.handleEditPatient}
        onConfirmDelete={patientActions.confirmDelete}
        onSaveMedicalHistory={patientActions.saveMedicalHistory}
        onConfirmBooking={patientActions.handleConfirmBooking}
      />
    </DashboardLayout>
  );
}
