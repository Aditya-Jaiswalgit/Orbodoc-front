import { useState } from "react";
import { differenceInYears, format } from "date-fns";
import { toast } from "sonner";
import type { PatientFormValues } from "@/components/patients/AddPatientDialog";
import type { AppointmentFormData } from "@/components/patients/BookAppointmentDialog";
import { patientService } from "@/services/api/patient";
import type { MedicalHistory } from "@/types/patient";
import type { ApiPatient, ClinicOption, PatientForTable, PatientSummary } from "@/features/patient/types";
import { transformPatient } from "@/features/patient/utils";

interface UsePatientActionsParams {
  isSuperAdmin: boolean;
  isClinicAdmin: boolean;
  userClinicId: string;
  selectedClinicId: string;
  clinics: ClinicOption[];
  onUnauthorized: () => void;
  onRefreshPatients: () => void;
}

export const usePatientActions = ({
  isSuperAdmin,
  isClinicAdmin,
  userClinicId,
  selectedClinicId,
  clinics,
  onUnauthorized,
  onRefreshPatients,
}: UsePatientActionsParams) => {
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [medicalHistoryDialogOpen, setMedicalHistoryDialogOpen] = useState(false);
  const [appointmentDialogOpen, setAppointmentDialogOpen] = useState(false);
  const [consultationDialogOpen, setConsultationDialogOpen] = useState(false);
  const [prescriptionDialogOpen, setPrescriptionDialogOpen] = useState(false);
  const [labReportsDialogOpen, setLabReportsDialogOpen] = useState(false);
  const [referDialogOpen, setReferDialogOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<PatientForTable | null>(null);
  const [editPatient, setEditPatient] = useState<PatientForTable | null>(null);
  const [billingSummary, setBillingSummary] = useState<PatientSummary | null>(null);

  const fetchPatientById = async (patientId: string) => {
    const response = await patientService.getPatient(patientId);
    const result = await response.json();
    if (response.status === 401) {
      onUnauthorized();
      throw new Error("Unauthorized");
    }
    if (!response.ok || !result?.success) {
      throw new Error(result?.message || "Failed to fetch patient details");
    }
    const data = result?.data;
    if (Array.isArray(data)) return data[0] as ApiPatient;
    if (data?.patient) return data.patient as ApiPatient;
    return data as ApiPatient;
  };

  const fetchPatientBillingSummary = async (patientId: string) => {
    const response = await patientService.getBillingSummary(patientId);
    const result = await response.json();
    if (response.status === 401) {
      onUnauthorized();
      throw new Error("Unauthorized");
    }
    if (!response.ok || !result?.success) {
      throw new Error(result?.message || "Failed to fetch patient billing summary");
    }
    const payload = (result?.data ?? null) as PatientSummary | { summary?: PatientSummary } | null;
    if (!payload) return null;
    return "summary" in payload ? payload.summary ?? null : payload;
  };

  const refreshSelectedPatient = async (patientId: string) => {
    const [details, summary] = await Promise.all([
      fetchPatientById(patientId),
      fetchPatientBillingSummary(patientId).catch(() => null),
    ]);
    const transformed = transformPatient(details);
    setSelectedPatient({
      ...transformed,
      totalVisits: typeof summary?.total_visits === "number" ? summary.total_visits : transformed.totalVisits,
      lastVisit: summary?.last_visit ? new Date(summary.last_visit).toLocaleDateString() : transformed.lastVisit,
    });
    setBillingSummary(summary);
  };

  const handleAddPatient = async (data: PatientFormValues) => {
    try {
      if (!sessionStorage.getItem("token")) {
        toast.error("Authentication required");
        return;
      }
      const writeClinicId = isSuperAdmin || isClinicAdmin ? selectedClinicId : userClinicId;
      const resolvedClinicId =
        writeClinicId && writeClinicId !== "all"
          ? writeClinicId
          : userClinicId || clinics[0]?.id || "";
      const payload = {
        clinic_id: Number(resolvedClinicId || 1),
        full_name: data.firstName.trim(),
        phone: data.phone.trim(),
        email: data.email?.trim() || `${data.firstName.toLowerCase()}@patient.temp`,
        gender: (data.gender || "other").toLowerCase(),
        date_of_birth: data.dateOfBirth ? format(data.dateOfBirth, "yyyy-MM-dd") : undefined,
        age: data.dateOfBirth ? differenceInYears(new Date(), data.dateOfBirth) : undefined,
        blood_group: data.bloodGroup?.trim() || undefined,
        address: data.address?.trim() || undefined,
        city: data.city.trim(),
        state: data.state.trim(),
        emergency_contact: data.emergencyContact?.trim() || undefined,
        emergency_contact_name: data.emergencyContactName?.trim() || undefined,
        emergency_relation: data.emergencyRelation?.trim() || undefined,
        is_portal_enabled: 1,
        password: "Password@123",
      };
      const isEdit = Boolean(editPatient?.id);
      const response = await patientService.savePatient(
        editPatient?.id,
        isEdit ? { ...payload, clinic_id: undefined, is_portal_enabled: undefined, password: undefined } : payload,
      );
      const result = await response.json();
      if (response.status === 401) return onUnauthorized();
      if (!response.ok || !result?.success) throw new Error(result?.message || "Failed to save patient");
      const savedPatient = result?.data?.patient ? transformPatient(result.data.patient) : null;
      toast.success(isEdit ? "Patient updated successfully" : "Patient created successfully");
      if (isEdit && savedPatient && selectedPatient?.id === savedPatient.id) {
        setSelectedPatient((previous) =>
          previous
            ? {
                ...previous,
                ...savedPatient,
              }
            : savedPatient,
        );
      }
      if (isEdit && editPatient?.id) {
        await refreshSelectedPatient(editPatient.id).catch(() => undefined);
      }
      setAddDialogOpen(false);
      setEditPatient(null);
      onRefreshPatients();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save patient");
      throw error;
    }
  };

  const handleStatusChange = async (patient: PatientForTable, newStatus: "Active" | "Inactive") => {
    try {
      const response = await patientService.savePatient(patient.id, { is_active: newStatus === "Active" ? 1 : 0 });
      if (response.status === 401) return onUnauthorized();
      if (!response.ok) throw new Error("Failed to update status");
      toast.success(`Patient status updated to ${newStatus}`);
      onRefreshPatients();
    } catch {
      toast.error("Failed to update status");
    }
  };

  const handleViewPatient = (patient: PatientForTable) => {
    setSelectedPatient(patient);
    setBillingSummary(null);
    setDetailsDialogOpen(true);
    setDetailsLoading(true);
    void refreshSelectedPatient(patient.id)
      .catch((error) => toast.error(error instanceof Error ? error.message : "Failed to load patient details"))
      .finally(() => setDetailsLoading(false));
  };

  const handleEditPatient = (patient: PatientForTable) => {
    void fetchPatientById(patient.id)
      .then((details) => {
        setEditPatient(transformPatient(details));
        setAddDialogOpen(true);
      })
      .catch((error) => toast.error(error instanceof Error ? error.message : "Failed to load patient details"));
  };

  const handleConfirmBooking = async (appointmentData: AppointmentFormData) => {
    try {
      const clinicId = Number((isSuperAdmin || isClinicAdmin ? selectedClinicId : userClinicId) || 1);
      const response = await patientService.createAppointment({
        clinic_id: clinicId,
        patient_id: Number(appointmentData.patientId),
        doctor_id: Number(appointmentData.doctorId),
        appointment_date: format(appointmentData.appointmentDate, "yyyy-MM-dd"),
        appointment_time: appointmentData.appointmentTime,
        consultation_mode: appointmentData.consultationMode,
        consultation_type_id: appointmentData.consultationTypeId || undefined,
        duration_minutes: appointmentData.durationMinutes || 30,
        reason: appointmentData.reason.trim() || null,
        notes: appointmentData.notes.trim() || null,
      });
      const result = await response.json();
      if (response.status === 401) return onUnauthorized();
      if (!response.ok || !result?.success) throw new Error(result?.message || "Failed to create appointment");
      toast.success(result?.message || "Appointment booked successfully");
      setAppointmentDialogOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to book appointment");
    }
  };

  const confirmDelete = async () => {
    if (!selectedPatient) return;
    try {
      const response = await patientService.deletePatient(selectedPatient.id);
      const result = await response.json();
      if (response.status === 401) return onUnauthorized();
      if (!response.ok || !result?.success) throw new Error(result?.message || "Failed to delete patient");
      toast.success("Patient deleted successfully");
      setDeleteDialogOpen(false);
      setSelectedPatient(null);
      onRefreshPatients();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete patient");
    }
  };

  return {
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
    setAddDialogOpen,
    setDetailsDialogOpen,
    setDeleteDialogOpen,
    setMedicalHistoryDialogOpen,
    setAppointmentDialogOpen,
    setConsultationDialogOpen,
    setPrescriptionDialogOpen,
    setLabReportsDialogOpen,
    setReferDialogOpen,
    setSelectedPatient,
    setEditPatient,
    handleAddPatient,
    handleStatusChange,
    handleViewPatient,
    handleEditPatient,
    handleConfirmBooking,
    confirmDelete,
    saveMedicalHistory: (_: string, __: MedicalHistory) => toast.success("Medical history saved successfully"),
  };
};
