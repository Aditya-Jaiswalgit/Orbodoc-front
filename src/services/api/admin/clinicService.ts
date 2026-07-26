import { apiFetchRaw } from "@/services/api/http";

export const adminClinicService = {
  listClinics: () => apiFetchRaw("/clinics"),
  listMyClinics: () => apiFetchRaw("/clinics/my-clinics"),
  getClinic: (clinicId: string | number) =>
    apiFetchRaw(`/clinics/${encodeURIComponent(String(clinicId))}`),
  addClinic: (body: unknown) =>
    apiFetchRaw("/clinics/add", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  updateClinic: (clinicId: string | number, body: unknown) =>
    apiFetchRaw(`/clinics/${encodeURIComponent(String(clinicId))}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),
  deleteClinic: (clinicId: string | number) =>
    apiFetchRaw(`/clinics/${encodeURIComponent(String(clinicId))}`, {
      method: "DELETE",
    }),
};
