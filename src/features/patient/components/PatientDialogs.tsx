import { AddPatientDialog, type PatientFormValues } from "@/components/patients/AddPatientDialog";
import { BookAppointmentDialog, type AppointmentFormData } from "@/components/patients/BookAppointmentDialog";
import { ConsultationDialog } from "@/components/patients/ConsultationDialog";
import { DeletePatientDialog } from "@/components/patients/DeletePatientDialog";
import { LabReportsDialog } from "@/components/patients/LabReportsDialog";
import { MedicalHistoryDialog } from "@/components/patients/MedicalHistoryDialog";
import { PatientDetailsDialog } from "@/components/patients/PatientDetailsDialog";
import { PrescriptionDialog } from "@/components/patients/PrescriptionDialog";
import { ReferPatientDialog } from "@/components/patients/ReferPatientDialog";
import type { MedicalHistory } from "@/types/patient";
import type { PatientForTable, PatientSummary } from "@/features/patient/types";
import { normalizeGenderValue } from "@/features/patient/utils";

interface PatientDialogsProps {
  addDialogOpen: boolean;
  detailsDialogOpen: boolean;
  detailsLoading: boolean;
  deleteDialogOpen: boolean;
  medicalHistoryDialogOpen: boolean;
  appointmentDialogOpen: boolean;
  consultationDialogOpen: boolean;
  prescriptionDialogOpen: boolean;
  labReportsDialogOpen: boolean;
  referDialogOpen: boolean;
  selectedPatient: PatientForTable | null;
  editPatient: PatientForTable | null;
  billingSummary: PatientSummary | null;
  clinicId: string | null;
  onAddDialogOpenChange: (open: boolean) => void;
  onDetailsDialogOpenChange: (open: boolean) => void;
  onDeleteDialogOpenChange: (open: boolean) => void;
  onMedicalHistoryDialogOpenChange: (open: boolean) => void;
  onAppointmentDialogOpenChange: (open: boolean) => void;
  onConsultationDialogOpenChange: (open: boolean) => void;
  onPrescriptionDialogOpenChange: (open: boolean) => void;
  onLabReportsDialogOpenChange: (open: boolean) => void;
  onReferDialogOpenChange: (open: boolean) => void;
  onSubmitPatient: (data: PatientFormValues) => Promise<void>;
  onEditPatient: (patient: PatientForTable) => void;
  onConfirmDelete: () => Promise<void>;
  onSaveMedicalHistory: (patientId: string, data: MedicalHistory) => void;
  onConfirmBooking: (appointmentData: AppointmentFormData) => Promise<void>;
}

const toEditDialogData = (patient: PatientForTable | null) =>
  patient
    ? {
        firstName: patient.firstName,
        email: patient.email,
        phone: patient.phone,
        dateOfBirth: patient.dateOfBirth ? new Date(patient.dateOfBirth) : undefined,
        gender: normalizeGenderValue(patient.gender),
        bloodGroup: patient.bloodGroup,
        address: patient.address,
        city: patient.city || "",
        state: patient.state || "",
        emergencyContact: patient.emergencyContact || "",
        emergencyContactName: patient.emergencyContactName || "",
        emergencyRelation: patient.emergencyRelation || "",
      }
    : null;

export const PatientDialogs = ({
  addDialogOpen,
  detailsDialogOpen,
  detailsLoading,
  deleteDialogOpen,
  medicalHistoryDialogOpen,
  appointmentDialogOpen,
  consultationDialogOpen,
  prescriptionDialogOpen,
  labReportsDialogOpen,
  referDialogOpen,
  selectedPatient,
  editPatient,
  billingSummary,
  clinicId,
  onAddDialogOpenChange,
  onDetailsDialogOpenChange,
  onDeleteDialogOpenChange,
  onMedicalHistoryDialogOpenChange,
  onAppointmentDialogOpenChange,
  onConsultationDialogOpenChange,
  onPrescriptionDialogOpenChange,
  onLabReportsDialogOpenChange,
  onReferDialogOpenChange,
  onSubmitPatient,
  onEditPatient,
  onConfirmDelete,
  onSaveMedicalHistory,
  onConfirmBooking,
}: PatientDialogsProps) => (
  <>
    <AddPatientDialog open={addDialogOpen} onOpenChange={onAddDialogOpenChange} onSubmit={onSubmitPatient} editData={toEditDialogData(editPatient)} />
    <PatientDetailsDialog open={detailsDialogOpen} onOpenChange={onDetailsDialogOpenChange} patient={selectedPatient} onEdit={onEditPatient} loading={detailsLoading} billingSummary={billingSummary} />
    <DeletePatientDialog open={deleteDialogOpen} onOpenChange={onDeleteDialogOpenChange} patient={selectedPatient} onConfirm={onConfirmDelete} />
    <MedicalHistoryDialog open={medicalHistoryDialogOpen} onOpenChange={onMedicalHistoryDialogOpenChange} patient={selectedPatient} onSave={onSaveMedicalHistory} />
    <BookAppointmentDialog open={appointmentDialogOpen} onOpenChange={onAppointmentDialogOpenChange} patient={selectedPatient} onBook={onConfirmBooking} clinicId={clinicId} />
    <ConsultationDialog open={consultationDialogOpen} onOpenChange={onConsultationDialogOpenChange} patient={selectedPatient} />
    <PrescriptionDialog open={prescriptionDialogOpen} onOpenChange={onPrescriptionDialogOpenChange} patient={selectedPatient} />
    <LabReportsDialog open={labReportsDialogOpen} onOpenChange={onLabReportsDialogOpenChange} patient={selectedPatient} />
    <ReferPatientDialog
      open={referDialogOpen}
      onOpenChange={onReferDialogOpenChange}
      patient={
        selectedPatient
          ? {
              id: selectedPatient.id,
              name: selectedPatient.firstName,
              patientCode: selectedPatient.patientCode,
            }
          : null
      }
    />
  </>
);
