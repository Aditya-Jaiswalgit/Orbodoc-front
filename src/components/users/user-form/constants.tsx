import {
  Building2,
  Calendar,
  IndianRupee,
  Pill,
  Stethoscope,
  TestTube,
  User,
} from "lucide-react";
import { z } from "zod";

import type { UserRole } from "@/types/clinic";
import { isTenDigitPhone, TEN_DIGIT_PHONE_MESSAGE } from "@/utils/phoneValidation";

export const roleConfig: Record<
  UserRole,
  { color: string; description: string; icon: React.ElementType; label: string }
> = {
  accountant: {
    color: "border-green-500 bg-green-50 dark:bg-green-900/20",
    description: "Finance - Payments, GST, Reports",
    icon: IndianRupee,
    label: "Accountant",
  },
  clinic_admin: {
    color: "border-blue-500 bg-blue-50 dark:bg-blue-900/20",
    description: "Clinic management - Settings, Users, Reports",
    icon: Building2,
    label: "Clinic Admin",
  },
  doctor: {
    color: "border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20",
    description: "Medical practice - EMR, Prescriptions",
    icon: Stethoscope,
    label: "Doctor",
  },
  lab_technician: {
    color: "border-cyan-500 bg-cyan-50 dark:bg-cyan-900/20",
    description: "Laboratory - Tests & Results",
    icon: TestTube,
    label: "Lab Technician",
  },
  patient: {
    color: "border-slate-500 bg-slate-50 dark:bg-slate-900/20",
    description: "Patient access - Appointments, Records",
    icon: User,
    label: "Patient",
  },
  pharmacist: {
    color: "border-rose-500 bg-rose-50 dark:bg-rose-900/20",
    description: "Pharmacy - Medicines, Billing",
    icon: Pill,
    label: "Pharmacist",
  },
  receptionist: {
    color: "border-amber-500 bg-amber-50 dark:bg-amber-900/20",
    description: "Front desk - Appointments, Registration",
    icon: Calendar,
    label: "Receptionist",
  },
};

export const userFormSchema = z.object({
  address: z.string().optional(),
  blood_group: z.string().optional(),
  consultation_fee: z.string().optional(),
  date_of_birth: z.string().optional(),
  department: z.string().optional(),
  email: z
    .string()
    .trim()
    .email({ message: "Please enter a valid email address" })
    .max(255, { message: "Email must be less than 255 characters" }),
  full_name: z
    .string()
    .trim()
    .min(2, { message: "Name must be at least 2 characters" })
    .max(100, { message: "Name must be less than 100 characters" }),
  gender: z.enum(["Male", "Female", "Other"]).optional(),
  phone: z.string().trim().refine(isTenDigitPhone, { message: TEN_DIGIT_PHONE_MESSAGE }),
  qualification: z.string().optional(),
  role: z.enum([
    "clinic_admin",
    "doctor",
    "receptionist",
    "pharmacist",
    "lab_technician",
    "accountant",
  ] as const),
  specialization: z.string().optional(),
  status: z.enum(["Active", "Inactive"] as const),
});

export const editUserSchema = userFormSchema.omit({ role: true });
