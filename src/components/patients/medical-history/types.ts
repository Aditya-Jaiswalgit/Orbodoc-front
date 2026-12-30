export interface PatientForDialog {
  id: string;
  firstName: string;
  patientCode: string;
}

export interface MedicineItem {
  prescription_item_id: string | number;
  medicine_name?: string | null;
  dosage?: string | null;
  frequency?: string | null;
  duration?: string | null;
  quantity?: number | null;
  instruction?: string | null;
}

export interface VisitItem {
  appointment_id: string | number;
  appointment_date?: string | null;
  appointment_time?: string | null;
  reason?: string | null;
  notes?: string | null;
  status?: string | null;
  doctor_name?: string | null;
  diagnosis?: string | null;
  symptoms?: string | null;
  advice?: string | null;
  prescription_id?: string | number | null;
  medicines?: MedicineItem[];
}

export interface LabReportItem {
  lab_test_id: string | number;
  test_name?: string | null;
  test_type?: string | null;
  sample_type?: string | null;
  price?: number | string | null;
  status?: string | null;
  created_at?: string | null;
  report_id?: string | number | null;
  report_file_url?: string | null;
  report_data?: Record<string, unknown> | string | null;
  remarks?: string | null;
  reference_range?: string | null;
  is_abnormal?: number | null;
  uploaded_at?: string | null;
  technician_name?: string | null;
  doctor_name?: string | null;
}

export interface HistoryPayload {
  patient: {
    id?: string | number | null;
    full_name?: string | null;
    patient_code?: string | null;
    clinic_name?: string | null;
    gender?: string | null;
    date_of_birth?: string | null;
    blood_group?: string | null;
    allergies?: string | null;
    emergency_contact?: string | null;
    emergency_contact_name?: string | null;
    emergency_relation?: string | null;
  };
  visits: VisitItem[];
  labReports: LabReportItem[];
  uploadedDocuments?: import("@/services/api/patient/patientDocumentService").PatientDocumentItem[];
}
