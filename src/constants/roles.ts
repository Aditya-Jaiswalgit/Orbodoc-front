export const ROLE_KEYS = {
  admin: "clinic_admin",
  doctor: "doctor",
  patient: "patient",
  receptionist: "receptionist",
} as const;

export const ROLE_ALIAS_MAP = {
  admin: "clinic_admin",
  clinic_admin: "clinic_admin",
  clinicadmin: "clinic_admin",
  super_admin: "super_admin",
  superadmin: "super_admin",
  doctor: "doctor",
  patient: "patient",
  receptionist: "receptionist",
  reception: "receptionist",
  pharmacist: "pharmacist",
  accountant: "accountant",
  accounts: "accountant",
  lab: "lab_technician",
  labtech: "lab_technician",
  labtechnician: "lab_technician",
  lab_technician: "lab_technician",
} as const;

export function normalizeAppRole(role?: string | null) {
  const normalized = String(role || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_")
    .replace(/_+/g, "_");

  return ROLE_ALIAS_MAP[normalized as keyof typeof ROLE_ALIAS_MAP] || normalized;
}

export const ROLE_FOLDERS = {
  admin: "@/features/admin",
  doctor: "@/features/doctor",
  patient: "@/features/patient",
  receptionist: "@/features/receptionist",
} as const;
