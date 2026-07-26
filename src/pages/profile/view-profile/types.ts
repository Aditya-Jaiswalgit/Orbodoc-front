export interface UserData {
  id: number;
  full_name: string;
  email: string | null;
  phone: string | null;
  country?: string | null;
  clinic_id: number;
  department: string | null;
  specialization: string | null;
  qualification: string | null;
  consultation_fee: number;
  available_days: string | null;
  profile_photo_url: string | null;
  address: string | null;
  is_verified: boolean;
  last_login_at: string;
  role_name: string;
  clinic_name: string;
  experience_years?: number | null;
  registration_number?: string | null;
  video_rate_per_minute?: number | null;
  doctor_type?: string | null;
  marketplace_status?: string | null;
  is_doctor?: boolean | number | null;
  is_video_enabled?: boolean | number | null;
  available_from?: string | null;
  available_to?: string | null;
  gender?: string | null;
  date_of_birth?: string | null;
  age?: number | null;
  blood_group?: string | null;
  city?: string | null;
  state?: string | null;
  emergency_contact?: string | null;
  emergency_contact_name?: string | null;
  emergency_relation?: string | null;
  allergies?: string | null;
  medical_history?: string | null;
  chronic_conditions?: string | null;
  current_medications?: string | null;
  patient_master_id?: number | null;
}

export interface ProfileResponse {
  success: boolean;
  message: string;
  data: {
    user: UserData;
  };
}

export interface ProfileData extends UserData {
  created_at?: string;
  updated_at?: string;
  is_active?: boolean;
}

export interface AppointmentHistoryItem {
  id: number | string;
  appointment_date?: string | null;
  appointment_time?: string | null;
  status?: string | null;
  patient_name?: string | null;
  reason?: string | null;
  consultation_mode?: string | null;
}

export interface ProfileFormData {
  full_name: string;
  email: string;
  phone: string;
  country: string;
  address: string;
  city: string;
  state: string;
  gender: string;
  date_of_birth: string;
  blood_group: string;
  emergency_contact: string;
  emergency_contact_name: string;
  emergency_relation: string;
  allergies: string;
  medical_history: string;
  chronic_conditions: string;
  current_medications: string;
  specialization: string;
  qualification: string;
  registration_number: string;
  experience_years: string;
  consultation_fee: string;
  video_rate_per_minute: string;
  available_days: string;
  available_from: string;
  available_to: string;
  profile_photo_url: string;
}

export interface LocationCountry {
  id: string;
  country_code: string;
  country_name: string;
}

export interface LocationState {
  id: number | string;
  state_code: string;
  state_name: string;
}

export interface LocationCity {
  id: number | string;
  city_name: string;
}
