export const PAYMENT_METHODS = ["cash", "upi", "card", "online", "other"];
export const BILL_STATUSES = ["pending", "paid", "partial", "cancelled"];
export const columnDefinitions = [
  { key: "patient_name", label: "Patient Name", defaultVisible: true },
  { key: "patient_phone", label: "Phone No", defaultVisible: true },
  { key: "patient_code", label: "Patient Code", defaultVisible: false },
  { key: "appointment_date", label: "Date", defaultVisible: true },
  { key: "appointment_time", label: "Time", defaultVisible: true },
  { key: "consultation_mode", label: "Consultation Mode", defaultVisible: true },
  { key: "doctor_name", label: "Doctor Name", defaultVisible: true },
  { key: "clinic_name", label: "Clinic", defaultVisible: false },
  { key: "specialization", label: "Specialization", defaultVisible: false },
  { key: "status", label: "Status", defaultVisible: true },
  { key: "reason", label: "Reason", defaultVisible: true },
  { key: "notes", label: "Notes", defaultVisible: false },
  { key: "duration", label: "Duration", defaultVisible: false },
  { key: "actions", label: "Actions", defaultVisible: true },
  { key: "share", label: "Share", defaultVisible: false },
];
