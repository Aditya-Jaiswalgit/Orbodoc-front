import type { PatientColumnVisibility } from "./types";

export const DEFAULT_PATIENT_COLUMN_VISIBILITY: PatientColumnVisibility = {
  patientCode: true,
  fullName: true,
  email: false,
  phone: true,
  gender: true,
  dateOfBirth: false,
  age: false,
  bloodGroup: true,
  address: false,
  city: false,
  state: false,
  emergencyContact: false,
  emergencyContactName: false,
  registrationDate: true,
  lastVisit: true,
  totalVisits: false,
  status: true,
  actions: true,
};
