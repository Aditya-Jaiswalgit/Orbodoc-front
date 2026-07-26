import { useEffect, useMemo } from "react";

import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useAuth } from "@/contexts/AuthContext";
import { DeleteMedicineItemDialog } from "@/features/doctor/components/prescription/DeleteMedicineItemDialog";
import { MedicineSearchCard } from "@/features/doctor/components/prescription/MedicineSearchCard";
import { PatientSearchCard } from "@/features/doctor/components/prescription/PatientSearchCard";
import { PrescriptionDetailsCard } from "@/features/doctor/components/prescription/PrescriptionDetailsCard";
import { PrescriptionHeader } from "@/features/doctor/components/prescription/PrescriptionHeader";
import { PrescriptionHistoryCard } from "@/features/doctor/components/prescription/PrescriptionHistoryCard";
import { PrescriptionFormDialog } from "@/features/doctor/components/prescription/dialog/PrescriptionFormDialog";
import { usePrescriptionActions } from "@/features/doctor/hooks/usePrescriptionActions";
import { usePrescriptionForm } from "@/features/doctor/hooks/usePrescriptionForm";
import { usePrescriptionQueries } from "@/features/doctor/hooks/usePrescriptionQueries";

export default function AddPrescription() {
  const { token, isLoading } = useAuth();
  const enabled = !isLoading && !!token;
  const queryParams = new URLSearchParams(window.location.search);
  const prescriptionIdFromUrl = queryParams.get("prescription_id");
  const appointmentIdFromUrl = queryParams.get("appointment_id");

  const queries = usePrescriptionQueries({ enabled });
  const formState = usePrescriptionForm({
    medicines: queries.medicines,
    onDetailsRefresh: queries.fetchPrescriptionDetails,
    onListRefresh: async (patientId?: string) => {
      await queries.fetchPrescriptionList("", patientId);
    },
    patients: queries.patients,
    setPatientSelectionInput: queries.setPatientSelectionInput,
    setSelectedPrescription: queries.setSelectedPrescription,
    setSelectedPrescriptionId: queries.setSelectedPrescriptionId,
  });
  const selectedPatient = useMemo(
    () =>
      queries.patients.find((patient) => patient.id === formState.form.patient_id) || null,
    [formState.form.patient_id, queries.patients],
  );
  const actions = usePrescriptionActions({
    fetchPrescriptionDetails: queries.fetchPrescriptionDetails,
    openEditModal: formState.openEditModal,
    selectedPrescriptionId: queries.selectedPrescriptionId,
    selectedPrescriptionPhone: queries.selectedPrescription?.patient_phone,
    setForm: formState.setForm,
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void queries.fetchPrescriptionList(
        queries.prescriptionSearch,
        formState.form.patient_id || undefined,
      );
    }, 300);
    return () => window.clearTimeout(timer);
  }, [
    formState.form.patient_id,
    queries.fetchPrescriptionList,
    queries.prescriptionSearch,
  ]);

  useEffect(() => {
    if (!token) return;
    if (prescriptionIdFromUrl) {
      void formState.openEditModal(prescriptionIdFromUrl);
      return;
    }
    if (appointmentIdFromUrl) {
      void actions.openByAppointmentId(appointmentIdFromUrl);
    }
  }, [actions, appointmentIdFromUrl, formState, prescriptionIdFromUrl, token]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PrescriptionHeader onAdd={formState.openAddModal} />

        <div className="grid gap-6 xl:grid-cols-2">
          <PatientSearchCard
            onPatientSelect={formState.selectPatientByName}
            patientLoading={queries.patientLoading}
            patientSearch={queries.patientSearch}
            patientSelectionInput={queries.patientSelectionInput}
            patients={queries.patients}
            searchChange={queries.setPatientSearch}
            selectedPatient={selectedPatient}
            selectedPatientId={formState.form.patient_id}
          />

          <MedicineSearchCard
            medicineLoading={queries.medicineLoading}
            medicineSearch={queries.medicineSearch}
            medicines={queries.medicines}
            onSearchChange={queries.setMedicineSearch}
          />
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <PrescriptionHistoryCard
            listLoading={queries.listLoading}
            onSearchChange={queries.setPrescriptionSearch}
            onSelect={queries.fetchPrescriptionDetails}
            prescriptionList={queries.prescriptionList}
            prescriptionSearch={queries.prescriptionSearch}
            selectedPatient={selectedPatient}
            selectedPrescriptionId={queries.selectedPrescriptionId}
          />

          <PrescriptionDetailsCard
            detailLoading={queries.detailLoading}
            onDeleteRequest={(itemId) => {
              actions.setDeleteItemId(itemId);
              actions.setShowDeleteDialog(true);
            }}
            onDownloadPDF={actions.handleDownloadPDF}
            onEdit={() => void formState.openEditModal(queries.selectedPrescriptionId)}
            onPrint={actions.handlePrint}
            onShare={actions.handleWhatsAppShare}
            pdfLoading={actions.pdfLoading}
            printLoading={actions.printLoading}
            recipientPhone={actions.recipientPhone}
            recipientPhoneError={actions.recipientPhoneError}
            selectedPrescription={queries.selectedPrescription}
            selectedPrescriptionId={queries.selectedPrescriptionId}
            setRecipientPhone={actions.setRecipientPhone}
            setWhatsAppMessage={actions.setWhatsAppMessage}
            whatsAppMessage={actions.whatsAppMessage}
            whatsappLoading={actions.whatsappLoading}
          />
        </div>
      </div>

      <PrescriptionFormDialog
        editLoading={formState.editLoading}
        editingPrescriptionId={formState.editingPrescriptionId}
        form={formState.form}
        isOpen={formState.isModalOpen}
        medicines={queries.medicines}
        onAddMedicineItem={actions.handleAddMedicineItem}
        onClose={formState.resetFormState}
        onOpenChange={formState.setIsModalOpen}
        onPickMedicine={formState.onPickMedicine}
        onSave={formState.handleSavePrescription}
        onSelectPatient={formState.selectPatientByName}
        onSetForm={formState.setForm}
        onUpdateMedicine={formState.updateMedicine}
        onUpdateTest={formState.updateTest}
        patientSelectionInput={queries.patientSelectionInput}
        patients={queries.patients}
        saveLoading={formState.saveLoading}
        selectedPatient={selectedPatient}
      />

      <DeleteMedicineItemDialog
        deleteLoading={actions.deleteLoading}
        onConfirm={() => void actions.handleDeleteMedicineItem()}
        onOpenChange={actions.setShowDeleteDialog}
        open={actions.showDeleteDialog}
      />
    </DashboardLayout>
  );
}
