import type { LabReport } from "@/types/patient";

export interface PatientForDialog {
  id: string;
  firstName: string;
}

export interface ExtendedLabReport extends LabReport {
  fileName?: string;
  fileData?: string;
}

export const labTestTypes = [
  "Complete Blood Count (CBC)",
  "Blood Sugar (Fasting)",
  "Blood Sugar (PP)",
  "HbA1c",
  "Lipid Profile",
  "Liver Function Test (LFT)",
  "Kidney Function Test (KFT)",
  "Thyroid Profile (T3, T4, TSH)",
  "Urine Routine",
  "Chest X-Ray",
  "ECG",
  "Ultrasound",
  "MRI",
  "CT Scan",
  "Other",
];
