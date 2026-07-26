export interface Patient {
  id: number;
  full_name: string;
  phone?: string;
  email?: string;
}

export interface Doctor {
  id: number;
  full_name: string;
  email?: string;
  specialization?: string;
}

export interface LabTechnician {
  id: number;
  full_name: string;
  email?: string;
}

export interface PrescriptionHistory {
  id: number;
  appointment_id?: string | number | null;
  appointment_date?: string | null;
  doctor_id?: number | null;
  doctor_name?: string | null;
  diagnosis?: string | null;
  advice?: string | null;
  created_at?: string;
  tests?: Array<{
    test_name?: string;
    name?: string;
    test_type?: string;
    type?: string;
    test_code?: string;
    code?: string;
  }>;
}

export interface AppointmentLite {
  id: string | number;
  appointment_date?: string;
  appointment_time?: string;
}

export interface ReportDataRow {
  parameter: string;
  value: string;
  unit: string;
  reference_range: string;
}

export interface InlineReportEditorState {
  reportId?: number;
  lab_test_id: number;
  price: string;
  remarks: string;
  reference_range: string;
  is_abnormal: string;
  report_rows: ReportDataRow[];
}

export interface LabTestRow {
  lab_test_id?: number;
  selected?: boolean;
  test_name: string;
  test_code: string;
  test_type: string;
  urgency: string;
  price: string;
  report_rows: ReportDataRow[];
}

export interface TestFormErrors {
  clinic_id?: string;
  patient_id?: string;
  test_name?: string;
  price?: string;
  patient_search?: string;
}

export interface ReportFormErrors {
  lab_test_id?: string;
  report_data?: string;
  test_search?: string;
}
