export type ConsultationMode = "in_person" | "video";

export interface PatientForDialog {
  id: string;
  patientCode: string;
  firstName: string;
  phone: string;
  bloodGroup: string;
}

export interface AppointmentFormData {
  patientId: string;
  doctorId: string;
  appointmentDate: Date;
  appointmentTime: string;
  consultationMode: ConsultationMode;
  consultationTypeId?: number | null;
  durationMinutes?: number;
  reason: string;
  notes: string;
  patientPhotoFile?: File | null;
  patientPhotoUrl?: string;
}

export interface DoctorOption {
  id: string;
  name: string;
  department?: string;
  doctorType?: string;
  consultationFee?: number;
  videoRatePerMinute?: number;
  isDoctor?: boolean;
  isVideoEnabled?: boolean;
  availableDays?: string;
}

export interface VideoPricingPreview {
  billing_model: "fixed_fee" | "per_minute";
  doctor_type: string;
  consultation_fee: number;
  rate_per_minute: number;
  reserve_minutes: number;
  required_amount: number;
  wallet_balance: number;
  available_talk_minutes: number;
  sufficient_balance: boolean;
}

export const consultationModes: {
  value: ConsultationMode;
  label: string;
}[] = [
  { value: "in_person", label: "In Person" },
  { value: "video", label: "Video Consultation" },
];
