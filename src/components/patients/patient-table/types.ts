export interface Patient {
  id: string;
  patientCode: string;
  firstName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  bloodGroup: string;
  address: string;
  emergencyContact: string;
  status: "Active" | "Inactive";
  registrationDate: string;
  lastVisit: string;
  totalVisits: number;
}

export interface PatientTableProps {
  patients: Patient[];
  onView: (patient: Patient) => void;
  onEdit: (patient: Patient) => void;
  onDelete: (patient: Patient) => void;
  onBookAppointment: (patient: Patient) => void;
  onMedicalHistory: (patient: Patient) => void;
  onConsultation: (patient: Patient) => void;
  onPrescription: (patient: Patient) => void;
  onLabReports: (patient: Patient) => void;
  onStatusChange: (patient: Patient, status: "Active" | "Inactive") => void;
}
