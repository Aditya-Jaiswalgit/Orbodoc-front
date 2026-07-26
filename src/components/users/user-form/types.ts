import type z from "zod";

import type { UserRole } from "@/types/clinic";
import type {
  editUserSchema,
  userFormSchema,
} from "@/components/users/user-form/constants";

export type UserFormValues = z.infer<typeof userFormSchema>;
export type EditUserValues = z.infer<typeof editUserSchema>;

export interface UserData {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: "Active" | "Inactive";
  specialization?: string;
  qualification?: string;
  consultation_fee?: string;
  department?: string;
  address?: string;
  date_of_birth?: string;
  gender?: "Male" | "Female" | "Other";
  blood_group?: string;
}
