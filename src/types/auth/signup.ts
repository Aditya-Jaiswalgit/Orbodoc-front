export type AuthTab = "signup" | "staff" | "patient";

export type Country = {
  id: number | string;
  country_code: string;
  country_name: string;
};

export type IndiaState = {
  id: number;
  state_code: string;
  state_name: string;
};

export type IndiaCity = {
  id: number;
  city_name: string;
};

export type RegistrationForm = {
  clinic_name: string;
  clinic_phone: string;
  clinic_email: string;
  clinic_address: string;
  clinic_city: string;
  clinic_state: string;
  facility_category?: string;
  registration_number?: string;
  accreditation_number?: string;
  bed_capacity?: string;
  owner_name: string;
  owner_email: string;
  owner_phone: string;
  owner_password: string;
  owner_confirm_password: string;
  doctor_specialization: string;
  doctor_experience: string;
  doctor_qualification: string;
  doctor_registration_no: string;
  doctor_department: string;
  doctor_consultation_fee: string;
};

export type RegistrationErrors = Partial<Record<keyof RegistrationForm, string>>;

export type StaffLoginForm = { email: string; password: string };
export type PatientLoginForm = { phone: string; password: string };

export type ForgotPasswordState = {
  open: boolean;
  loading: boolean;
  message: string;
  error: string;
  email: string;
  otp: string;
  token: string;
  newPassword: string;
  confirmPassword: string;
  step: 1 | 2 | 3;
  showNewPassword: boolean;
  showConfirmPassword: boolean;
};
