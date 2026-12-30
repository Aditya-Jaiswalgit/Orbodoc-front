import type { ApiPatient, PatientForTable } from "./types";

const isActiveValue = (value: ApiPatient["is_active"]) =>
  value === true ||
  value === 1 ||
  ["1", "true", "active"].includes(String(value ?? "").trim().toLowerCase());

export const normalizeGenderValue = (
  value?: string | null,
): "Male" | "Female" | "Other" => {
  const normalized = String(value || "")
    .trim()
    .toLowerCase();
  if (normalized === "male") return "Male";
  if (normalized === "female") return "Female";
  return "Other";
};

export const transformPatient = (apiPatient: ApiPatient): PatientForTable => {
  const patientId = String(apiPatient.id ?? "");
  const fullName = String(apiPatient.full_name ?? "").trim();

  return {
    id: patientId,
    patientCode:
      String(apiPatient.patient_code ?? "").trim() ||
      `PT-${patientId.slice(0, 8)}`,
    uhid: String(apiPatient.uhid ?? "").trim() || undefined,
    firstName: fullName,
    email: String(apiPatient.email ?? ""),
    phone: String(apiPatient.phone ?? ""),
    dateOfBirth: apiPatient.date_of_birth || "",
    gender: normalizeGenderValue(apiPatient.gender),
    bloodGroup: apiPatient.blood_group || "",
    address:
      apiPatient.address ||
      [apiPatient.city, apiPatient.state].filter(Boolean).join(", "),
    emergencyContact: apiPatient.emergency_contact || "",
    city: apiPatient.city || "",
    state: apiPatient.state || "",
    emergencyContactName: apiPatient.emergency_contact_name || "",
    emergencyRelation: apiPatient.emergency_relation || "",
    status: isActiveValue(apiPatient.is_active) ? "Active" : "Inactive",
    registrationDate: new Date(apiPatient.created_at).toLocaleDateString(),
    lastVisit: apiPatient.last_visit
      ? new Date(apiPatient.last_visit).toLocaleDateString()
      : "",
    totalVisits: apiPatient.total_visits || 0,
  };
};
