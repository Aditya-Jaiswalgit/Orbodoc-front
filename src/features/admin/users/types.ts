import type z from "zod";

import type { UserRole, UserStatus } from "@/types/clinic";
import type { addUserFormSchema } from "@/features/admin/users/constants";

export interface ApiUser {
  id: string;
  email: string;
  role: UserRole;
  full_name: string;
  phone: string;
  address: string | null;
  department: string | null;
  specialization: string | null;
  consultation_fee?: number | string | null;
  is_doctor?: number | boolean | null;
  is_active: boolean;
  created_at: string;
}

export interface ApiResponse {
  success: boolean;
  data: ApiUser[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
}

export type AddUserFormValues = z.infer<typeof addUserFormSchema>;

export type UiUser = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: UserRole;
  department: string | null;
  consultation_fee?: number | string | null;
  is_doctor?: number | boolean | null;
  status: UserStatus;
  created_at: string;
  last_login?: string;
};
