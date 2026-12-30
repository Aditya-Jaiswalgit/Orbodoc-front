export type FacilityEntityType = "clinic" | "hospital" | "lab" | "independent_doctor";

export const isHospitalEntity = (entityType?: string | null): boolean =>
  String(entityType || "clinic").trim().toLowerCase() === "hospital";

export const getFacilityLabel = (entityType?: string | null): string => {
  const normalized = String(entityType || "clinic").trim().toLowerCase();
  if (normalized === "hospital") return "Hospital";
  if (normalized === "lab") return "Lab";
  if (normalized === "independent_doctor") return "Solo Doctor";
  return "Clinic";
};

export function getFacilityLabels(entityType?: string | null, role?: string | null) {
  const normalizedRole = String(role || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  if (normalizedRole === "super_admin") {
    return {
      singular: "Facility",
      plural: "Facilities",
      lower: "facility",
      lowerPlural: "facilities",
      management: "Facility Management",
      adminRole: "Super Admin",
    };
  }
  if (isHospitalEntity(entityType)) {
    return {
      singular: "Hospital",
      plural: "Hospitals",
      lower: "hospital",
      lowerPlural: "hospitals",
      management: "Hospital Management",
      adminRole: "Hospital Admin",
    };
  }
  return {
    singular: "Clinic",
    plural: "Clinics",
    lower: "clinic",
    lowerPlural: "clinics",
    management: "Clinic Management",
    adminRole: "Clinic Admin",
  };
}

// Offline/initial fallback synced with MySQL `facility_categories` master table
export const FACILITY_CATEGORIES = {
  clinic: [
    "General",
    "Dental",
    "Skin & Dermatology",
    "Orthopedic",
    "Pediatric",
    "Eye Care",
    "Gynecology",
    "Other",
  ],
  hospital: [
    "General Hospital",
    "Multispecialty",
    "Super-specialty",
    "Maternity & Child Care",
    "Pediatric / Children's Hospital",
    "Orthopedic Hospital",
    "Cardiology / Heart Hospital",
    "Cancer / Oncology Hospital",
    "Neurology & Spine Hospital",
    "Eye Hospital",
    "Dental Hospital",
    "ENT Hospital",
    "Kidney / Urology & Dialysis Center",
    "Psychiatric / Mental Health Hospital",
    "Trauma & Emergency Hospital",
    "Nursing Home",
    "Government / District Hospital",
    "Primary / Community Health Center (PHC / CHC)",
    "Medical College & Teaching Hospital",
    "AYUSH / Ayurvedic / Homeopathic Hospital",
    "Rehabilitation / Physiotherapy Hospital",
    "Charitable / Trust Hospital",
    "Other",
  ],
} as const;
