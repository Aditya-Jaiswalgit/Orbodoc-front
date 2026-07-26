import type { ApiDoctor, Doctor } from "@/features/admin/doctors/types";

export const specializations = [
  "All Specializations",
  "Cardiology",
  "Dermatology",
  "Orthopedics",
  "Pediatrics",
  "Neurology",
  "Gynecology",
  "General Medicine",
  "Psychiatry",
];

export const transformApiDoctor = (apiDoctor: ApiDoctor): Doctor => {
  const consultationFee = Math.floor(Math.random() * 500) + 300;
  const patientsToday = Math.floor(Math.random() * 20) + 1;
  const totalPatients = Math.floor(Math.random() * 3000) + 500;
  const experienceYears = Math.floor(Math.random() * 20) + 3;

  return {
    availability_status: apiDoctor.is_active ? "Available" : "Unavailable",
    consultation_fee: consultationFee,
    created_at: new Date(apiDoctor.created_at).toLocaleDateString(),
    email: apiDoctor.email,
    experience_years: experienceYears,
    full_name: apiDoctor.full_name,
    id: apiDoctor.id,
    patients_today: patientsToday,
    phone: apiDoctor.phone,
    qualification: "MBBS, MD",
    specialization:
      apiDoctor.specialization || apiDoctor.department || "General Medicine",
    total_patients: totalPatients,
  };
};
