import { apiFetchRaw } from "@/services/api/http";

export const adminUserService = {
  listUsersByRole: (role: string) =>
    apiFetchRaw(`/clinic-admin/users/${encodeURIComponent(role)}`),
  createUser: (body: unknown) =>
    apiFetchRaw("/clinic-admin/users", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  listDoctors: () => apiFetchRaw("/clinic-admin/users/doctor"),
};
