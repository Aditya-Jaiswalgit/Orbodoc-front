import { apiRequest } from "@/services/api/client";

export type AuthProfile = {
  id: string;
  email: string;
  role: string;
  clinic_id: string | null;
  full_name: string;
  phone: string;
  address: string;
  department: string | null;
  specialization: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by: string;
  clinic_name?: string;
};

export type UpdateProfilePayload = {
  full_name: string;
  phone: string;
  address: string;
};

export async function getMyProfile(): Promise<AuthProfile> {
  return apiRequest<AuthProfile>("/auth/profile", {
    method: "GET",
  });
}

export async function updateMyProfile(payload: UpdateProfilePayload): Promise<AuthProfile> {
  return apiRequest<AuthProfile>("/auth/profile", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function changeMyPassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ success?: boolean; message?: string }> {
  return apiRequest<{ success?: boolean; message?: string }>("/auth/change-password", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}
