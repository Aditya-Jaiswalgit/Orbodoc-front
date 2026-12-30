import { API_ROOT } from "@/config/api";
import { apiRequest } from "@/services/api/client";
import type { HistoryPayload } from "@/components/patients/medical-history/types";

export type ReferralStatus =
  | "pending"
  | "accepted"
  | "booked"
  | "completed"
  | "declined";

export type ReferralUrgency = "routine" | "urgent";

export interface TargetClinic {
  id: number;
  name: string;
  city?: string | null;
  state?: string | null;
  entity_type?: string | null;
  phone?: string | null;
}

export interface TargetDoctor {
  id: number;
  clinic_id: number;
  full_name: string;
  specialization?: string | null;
  qualification?: string | null;
  consultation_fee?: number | null;
  email?: string | null;
  phone?: string | null;
  available_days?: string | null;
}

export interface DoctorSlot {
  time: string;
  available: boolean;
}

export interface PatientPrescriptionOption {
  id: number;
  appointment_id?: number | null;
  patient_id: number;
  clinic_id: number;
  diagnosis?: string | null;
  appointment_date?: string | null;
  appointment_time?: string | null;
  doctor_name?: string | null;
  clinic_name?: string | null;
}

export interface ReferralItem {
  id: number;
  referral_code: string;
  patient_id: number;
  from_clinic_id: number;
  from_doctor_id?: number | null;
  source_appointment_id?: number | null;
  source_prescription_id?: number | null;
  to_clinic_id: number;
  to_doctor_id?: number | null;
  suggested_date?: string | null;
  suggested_time?: string | null;
  share_patient_details: number;
  share_medical_history: number;
  share_prescriptions: number;
  patient_consent: number;
  consent_method?: string | null;
  consent_given_at?: string | null;
  consent_recorded_by?: number | null;
  reason: string;
  clinical_notes?: string | null;
  urgency: ReferralUrgency;
  status: ReferralStatus;
  decline_reason?: string | null;
  target_patient_id?: number | null;
  target_appointment_id?: number | null;
  created_at: string;
  updated_at?: string;
  patient_name: string;
  patient_code?: string | null;
  patient_phone?: string | null;
  patient_email?: string | null;
  patient_gender?: string | null;
  patient_dob?: string | null;
  patient_blood_group?: string | null;
  patient_allergies?: string | null;
  from_clinic_name: string;
  from_clinic_city?: string | null;
  to_clinic_name: string;
  to_clinic_city?: string | null;
  from_doctor_name?: string | null;
  from_doctor_specialization?: string | null;
  to_doctor_name?: string | null;
  to_doctor_specialization?: string | null;
  created_by_name?: string | null;
  is_patient_shared?: number | boolean;
}

export interface ReferredPrescriptionDetail {
  id: number;
  symptoms?: string | null;
  diagnosis?: string | null;
  advice?: string | null;
  follow_up_days?: number | null;
  created_at?: string | null;
  doctor_name?: string | null;
  clinic_name?: string | null;
  items?: Array<{
    id: number;
    medicine_name: string;
    dosage?: string | null;
    frequency?: string | null;
    duration?: string | null;
    instruction?: string | null;
    quantity?: number | null;
  }>;
  tests?: Array<{
    id: number;
    test_name: string;
    test_type?: string | null;
    urgency?: string | null;
    status?: string | null;
  }>;
}

export interface ReferralDetailPayload {
  referral: ReferralItem;
  patient: (HistoryPayload["patient"] & { phone?: string | null; email?: string | null }) | null;
  visits: HistoryPayload["visits"];
  labReports: HistoryPayload["labReports"];
  prescription: ReferredPrescriptionDetail | null;
  uploadedDocuments?: import("@/services/api/patient/patientDocumentService").PatientDocumentItem[];
}

export interface CreateReferralPayload {
  patient_id: number;
  to_clinic_id: number;
  to_doctor_id?: number | null;
  source_appointment_id?: number | null;
  source_prescription_id?: number | null;
  suggested_date?: string | null;
  suggested_time?: string | null;
  share_patient_details: boolean;
  share_medical_history: boolean;
  share_prescriptions: boolean;
  patient_consent: boolean;
  reason: string;
  clinical_notes?: string;
  urgency: ReferralUrgency;
}

export const referralService = {
  async getTargetClinics(): Promise<TargetClinic[]> {
    const data = await apiRequest<{ clinics: TargetClinic[] }>("/referrals/targets/clinics");
    return data?.clinics || [];
  },

  async getTargetDoctors(clinicId: number | string): Promise<TargetDoctor[]> {
    const data = await apiRequest<{ doctors: TargetDoctor[] }>(
      `/referrals/targets/doctors?clinic_id=${encodeURIComponent(String(clinicId))}`,
    );
    return data?.doctors || [];
  },

  async getDoctorFreeSlots(doctorId: number | string, date: string): Promise<DoctorSlot[]> {
    const data = await apiRequest<{ slots: DoctorSlot[] }>(
      `/doctors/marketplace/slots?doctor_id=${encodeURIComponent(String(doctorId))}&date=${encodeURIComponent(date)}`,
    );
    return data?.slots || [];
  },

  async getPatientPrescriptions(patientId: number | string): Promise<PatientPrescriptionOption[]> {
    try {
      const data = await apiRequest<{ prescriptions: PatientPrescriptionOption[] }>(
        `/referrals/patient-prescriptions?patient_id=${encodeURIComponent(String(patientId))}`,
      );
      if (Array.isArray(data?.prescriptions)) return data.prescriptions;
    } catch {
      // Fallback to standard prescriptions list API (e.g., if referral route not restarted yet)
    }

    const fallback = await apiRequest<{ data?: Array<Record<string, unknown>> } | Array<Record<string, unknown>>>(
      `/prescriptions?patient_id=${encodeURIComponent(String(patientId))}&limit=50`,
    );
    const list = Array.isArray(fallback)
      ? fallback
      : Array.isArray(fallback?.data)
        ? fallback.data
        : [];
    return list.map((row) => ({
      id: Number(row.id),
      appointment_id: row.appointment_id ? Number(row.appointment_id) : null,
      patient_id: Number(row.patient_id || patientId),
      clinic_id: Number(row.clinic_id || 0),
      diagnosis: row.diagnosis ? String(row.diagnosis) : null,
      appointment_date: row.appointment_date
        ? String(row.appointment_date).slice(0, 10)
        : row.created_at
          ? String(row.created_at).slice(0, 10)
          : null,
      appointment_time: row.appointment_time ? String(row.appointment_time).slice(0, 5) : null,
      doctor_name: row.doctor_name ? String(row.doctor_name) : null,
      clinic_name: row.clinic_name ? String(row.clinic_name) : null,
    }));
  },

  async createReferral(payload: CreateReferralPayload): Promise<ReferralItem> {
    const data = await apiRequest<{ referral: ReferralItem }>("/referrals", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return data.referral;
  },

  async listReferrals(params: {
    direction: "incoming" | "outgoing";
    status?: string;
    search?: string;
  }): Promise<ReferralItem[]> {
    const query = new URLSearchParams({ direction: params.direction });
    if (params.status && params.status !== "all") query.set("status", params.status);
    if (params.search?.trim()) query.set("search", params.search.trim());
    const data = await apiRequest<{ referrals: ReferralItem[] }>(`/referrals?${query.toString()}`);
    return data?.referrals || [];
  },

  async getReferralDetail(id: number | string): Promise<ReferralDetailPayload> {
    return apiRequest<ReferralDetailPayload>(`/referrals/${encodeURIComponent(String(id))}`);
  },

  async updateReferralStatus(
    id: number | string,
    status: "accepted" | "declined" | "completed",
    declineReason?: string,
  ): Promise<ReferralItem> {
    const data = await apiRequest<{ referral: ReferralItem }>(
      `/referrals/${encodeURIComponent(String(id))}/status`,
      {
        method: "PUT",
        body: JSON.stringify({ status, decline_reason: declineReason || undefined }),
      },
    );
    return data.referral;
  },

  async bookFromReferral(
    id: number | string,
    payload: {
      doctor_id: number;
      appointment_date: string;
      appointment_time: string;
      consultation_mode?: "in_person" | "video";
    },
  ): Promise<{ referral: ReferralItem; target_patient_id: number; target_appointment_id: number }> {
    return apiRequest(`/referrals/${encodeURIComponent(String(id))}/book`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async createShareLink(payload: {
    patient_id?: number;
    share_patient_details: boolean;
    share_medical_history: boolean;
    share_prescriptions: boolean;
    expires_in: "24h" | "7d" | "30d";
    recipient_email?: string;
  }): Promise<{
    share_url: string;
    token: string;
    expires_in: string;
    expires_at: string;
    wa_link: string;
    email_sent: boolean;
    shared_items: string[];
  }> {
    return apiRequest("/referrals/share-link", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async getSharedRecordsByToken(token: string): Promise<{
    patient: HistoryPayload["patient"];
    visits: HistoryPayload["visits"];
    labReports: HistoryPayload["labReports"];
    sharedScope: {
      patient_details: boolean;
      medical_history: boolean;
      prescriptions: boolean;
    };
    expiresAt: string | null;
  }> {
    const base = API_ROOT.replace(/\/$/, "");
    const response = await fetch(`${base}/referrals/shared/${encodeURIComponent(token)}`);
    const json = await response.json().catch(() => null);
    if (!response.ok || !json?.success) {
      throw new Error(json?.message || "This share link is invalid or has expired.");
    }
    return json.data;
  },
};
