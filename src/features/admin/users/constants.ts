import { Calendar, IndianRupee, Pill, Stethoscope, TestTube, User } from "lucide-react";
import z from "zod";

import {
  isTenDigitPhone,
  TEN_DIGIT_PHONE_MESSAGE,
} from "@/utils/phoneValidation";
import type { UserRole, UserStatus } from "@/types/clinic";
import type { ApiUser, UiUser } from "@/features/admin/users/types";

export const addUserFormSchema = z.object({
  address: z
    .string()
    .trim()
    .min(5, { message: "Address must be at least 5 characters" })
    .max(500, { message: "Address must be less than 500 characters" }),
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
  password: z
    .string()
    .min(8, { message: "Password must be at least 8 characters" })
    .regex(/[A-Z]/, { message: "Password must contain at least one uppercase letter" })
    .regex(/[a-z]/, { message: "Password must contain at least one lowercase letter" })
    .regex(/[0-9]/, { message: "Password must contain at least one number" })
    .regex(/[!@#$%^&*(),.?":{}|<>]/, {
      message: "Password must contain at least one special character",
    }),
  phone: z.string().trim().refine(isTenDigitPhone, {
    message: TEN_DIGIT_PHONE_MESSAGE,
  }),
  role: z.enum([
    "doctor",
    "lab_technician",
    "pharmacist",
    "accountant",
    "receptionist",
  ]),
});

export const roleConfig: Record<
  UserRole,
  { color: string; description: string; icon: React.ElementType; label: string }
> = {
  accountant: {
    color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    description: "Payments, GST, Reports",
    icon: IndianRupee,
    label: "Accountant",
  },
  doctor: {
    color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
    description: "EMR, Prescriptions",
    icon: Stethoscope,
    label: "Doctor",
  },
  lab_technician: {
    color: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400",
    description: "Tests & Results",
    icon: TestTube,
    label: "Lab Technician",
  },
  patient: {
    color: "bg-slate-100 text-slate-700 dark:bg-slate-900/30 dark:text-slate-400",
    description: "Appointments, Records",
    icon: User,
    label: "Patient",
  },
  pharmacist: {
    color: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400",
    description: "Medicines, Billing",
    icon: Pill,
    label: "Pharmacist",
  },
  receptionist: {
    color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
    description: "Appointments, Registration",
    icon: Calendar,
    label: "Receptionist",
  },
};

export const transformApiUser = (apiUser: ApiUser): UiUser => ({
  consultation_fee: apiUser.consultation_fee,
  created_at: new Date(apiUser.created_at).toLocaleDateString(),
  department: apiUser.department,
  email: apiUser.email,
  full_name: apiUser.full_name,
  id: apiUser.id,
  is_doctor: apiUser.is_doctor,
  last_login: undefined,
  phone: apiUser.phone,
  role: apiUser.role,
  status: apiUser.is_active ? "Active" : ("Inactive" as UserStatus),
});
