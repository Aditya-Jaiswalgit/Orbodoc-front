import { apiRequest } from "@/services/api/client";

export interface PatientVitals {
  id?: number;
  clinic_id?: number;
  patient_id?: number;
  appointment_id?: number | null;
  recorded_by?: number;
  recorded_by_name?: string | null;
  bp_systolic?: number | string | null;
  bp_diastolic?: number | string | null;
  pulse_rate?: number | string | null;
  temperature?: number | string | null;
  spo2?: number | string | null;
  respiratory_rate?: number | string | null;
  height_cm?: number | string | null;
  weight_kg?: number | string | null;
  bmi?: number | string | null;
  notes?: string | null;
  recorded_at?: string;
}

export interface OpdConsultationRecord {
  id?: number;
  clinic_id?: number;
  appointment_id?: number;
  patient_id?: number;
  doctor_id?: number;
  vitals_id?: number | null;
  chief_complaints?: string | null;
  medical_history_notes?: string | null;
  clinical_examination?: string | null;
  diagnosis?: string | null;
  treatment_plan?: string | null;
  doctor_notes?: string | null;
  follow_up_date?: string | null;
  follow_up_advice?: string | null;
  status?: "draft" | "completed";
  completed_at?: string | null;
}

export interface OpdConsultationBundle {
  appointment: {
    id: number;
    clinic_id: number;
    patient_id: number;
    doctor_id: number;
    appointment_date: string;
    appointment_time: string;
    consultation_mode: string;
    consultation_type_id?: number | null;
    consultation_fee?: number | null;
    consultation_type_name?: string | null;
    consultation_type_code?: string | null;
    status: string;
    queue_status: string;
    token_label?: string | null;
    reason?: string | null;
    notes?: string | null;
    follow_up_date?: string | null;
    patient_name: string;
    patient_code?: string | null;
    patient_phone?: string | null;
    patient_gender?: string | null;
    patient_age?: number | string | null;
    patient_blood_group?: string | null;
    uhid?: string | null;
    doctor_name: string;
    specialization?: string | null;
    department_name?: string | null;
    clinic_name?: string | null;
  };
  consultation: OpdConsultationRecord | null;
  vitals: PatientVitals | null;
  prescription: {
    id: number;
    symptoms?: string | null;
    diagnosis?: string | null;
    advice?: string | null;
    follow_up_days?: number | null;
  } | null;
  previous_visits_count: number;
  documents_count: number;
}

export interface PatientConsultationHistory {
  consultations: Array<
    OpdConsultationRecord & {
      appointment_date: string;
      appointment_time: string;
      doctor_name: string;
      specialization?: string | null;
      clinic_name?: string | null;
      bp_systolic?: number | null;
      bp_diastolic?: number | null;
      pulse_rate?: number | null;
      temperature?: number | null;
      spo2?: number | null;
      height_cm?: number | null;
      weight_kg?: number | null;
      bmi?: number | null;
    }
  >;
  vitals_history: PatientVitals[];
}

export const opdConsultationService = {
  async getByAppointment(appointmentId: number | string) {
    return await apiRequest<OpdConsultationBundle>(
      `/opd-consultations/appointment/${encodeURIComponent(String(appointmentId))}`,
    );
  },

  async saveVitals(payload: PatientVitals) {
    return await apiRequest<PatientVitals>(`/opd-consultations/vitals`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async saveConsultation(
    appointmentId: number | string,
    payload: Partial<OpdConsultationRecord> & { vitals?: PatientVitals },
  ) {
    return await apiRequest<{ consultation: OpdConsultationRecord; vitals: PatientVitals | null }>(
      `/opd-consultations/appointment/${encodeURIComponent(String(appointmentId))}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      },
    );
  },

  async getPatientHistory(patientId: number | string) {
    return await apiRequest<PatientConsultationHistory>(
      `/opd-consultations/patient/${encodeURIComponent(String(patientId))}/history`,
    );
  },
};
