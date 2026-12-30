export interface ApiPatient {
  id: string | number;
  patient_code?: string | null;
  uhid?: string | null;
  email: string;
  full_name: string;
  phone: string;
  gender?: string | null;
  address: string | null;
  city?: string | null;
  state?: string | null;
  age?: number | null;
  is_active: boolean | number | string;
  created_at: string;
  date_of_birth: string | null;
  blood_group: string | null;
  emergency_contact: string | null;
  emergency_contact_name?: string | null;
  emergency_relation?: string | null;
  allergies: string | null;
  total_visits: number;
  last_visit: string | null;
}

export interface PaginatedPatientData {
  total: number;
  page: number;
  limit: number;
  data: ApiPatient[];
  stats?: {
    total_patients: number;
    active_patients: number;
    inactive_patients: number;
    today_visits: number;
    new_this_week: number;
  };
}

export interface PatientApiResponse {
  success: boolean;
  message?: string;
  data: ApiPatient[] | PaginatedPatientData;
}

export interface PatientSummary {
  patient_id?: number;
  treatment_bills_count?: number;
  treatment_total_amount?: number;
  treatment_paid?: number;
  treatment_due?: number;
  medicine_bills_count?: number;
  medicine_total_amount?: number;
  medicine_paid?: number;
  medicine_due?: number;
  grand_total_amount?: number;
  total_bills?: number;
  total_paid?: number;
  total_due?: number;
  total_visits?: number;
  last_visit?: string | null;
}

export interface PatientForTable {
  id: string;
  patientCode: string;
  uhid?: string;
  firstName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  bloodGroup: string;
  address: string;
  emergencyContact: string;
  city?: string;
  state?: string;
  emergencyContactName?: string;
  emergencyRelation?: string;
  status: "Active" | "Inactive";
  registrationDate: string;
  lastVisit: string;
  totalVisits: number;
}

export interface ClinicOption {
  id: string;
  name: string;
}

export interface PatientColumnVisibility {
  patientCode: boolean;
  fullName: boolean;
  email: boolean;
  phone: boolean;
  gender: boolean;
  dateOfBirth: boolean;
  age: boolean;
  bloodGroup: boolean;
  address: boolean;
  city: boolean;
  state: boolean;
  emergencyContact: boolean;
  emergencyContactName: boolean;
  registrationDate: boolean;
  lastVisit: boolean;
  totalVisits: boolean;
  status: boolean;
  actions: boolean;
}
