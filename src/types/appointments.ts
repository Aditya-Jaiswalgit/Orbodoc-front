import type { LucideIcon } from "lucide-react";

export type ApiAppointment = {
  id: string | number;
  prescription_id?: string | number | null;
  patient_id?: string | number | null;
  doctor_id?: string | number | null;
  patient_name?: string | null;
  patient_phone?: string | null;
  doctor_name?: string | null;
  department?: string | null;
  appointment_date?: string | null;
  appointment_time?: string | null;
  status?: string | null;
  reason?: string | null;
  type?: string | null;
};

export type Appointment = {
  id: string;
  prescription_id: string;
  patient_id: string;
  doctor_id: string;
  patient_name: string;
  patient_phone: string;
  doctor_name: string;
  department: string;
  date: string;
  time: string;
  status: string;
  statusToken: string;
  type: string;
};

export type AppointmentStatusConfig = Record<
  string,
  { icon: LucideIcon; color: string }
>;
