export type Patient = {
  id: string;
  full_name: string;
  phone: string;
  email: string;
  date_of_birth: string | null;
  blood_group: string | null;
};

export type Medicine = {
  id: string;
  name: string;
  generic_name?: string | null;
  stock_quantity?: number;
};

export type MedicineItem = {
  id?: string;
  medicine_id: string;
  medicine_name: string;
  dosage: string;
  frequency: string;
  duration: string;
  quantity: number;
  instruction: string;
};

export type TestItem = {
  id?: string;
  test_name: string;
  test_type?: string;
  priority: string;
  instructions: string;
  price?: number;
};

export type PrescriptionForm = {
  clinic_id?: number;
  appointment_id?: string;
  patient_id: string;
  doctor_id?: string;
  chief_complaint?: string;
  symptoms?: string;
  diagnosis: string;
  overall_prescription?: string;
  advice: string;
  follow_up_days?: number;
  status: string;
  medicines: MedicineItem[];
  tests: TestItem[];
};

export type PrescriptionListItem = {
  id: string;
  patient_id: string;
  patient_name: string;
  patient_phone: string;
  diagnosis: string | null;
  overall_prescription: string | null;
  follow_up_date: string | null;
  status: string;
  created_at: string;
  medicine_count: number;
  test_count: number;
};

export type PrescriptionDetail = {
  id: string;
  patient_id?: string;
  patient_name: string;
  patient_phone: string;
  chief_complaint?: string;
  symptoms?: string;
  diagnosis: string | null;
  overall_prescription: string | null;
  advice: string | null;
  follow_up_date: string | null;
  follow_up_days?: number;
  status: string;
  items?: MedicineItem[];
  tests?: TestItem[];
  appointment_id?: string;
  doctor_id?: string;
  clinic_id?: number;
};
