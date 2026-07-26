import { apiFetchRaw } from "@/services/api/http";

export const patientService = {
  listPatients: (query: string) =>
    apiFetchRaw(`/patients${query ? `?${query}` : ""}`),

  listClinics: (isSuperAdmin: boolean) =>
    apiFetchRaw(isSuperAdmin ? "/clinics" : "/clinics/my-clinics"),

  getPatient: (patientId: string | number) =>
    apiFetchRaw(`/patients/${encodeURIComponent(String(patientId))}`),

  getBillingSummary: (patientId: string | number) =>
    apiFetchRaw(
      `/patients/${encodeURIComponent(String(patientId))}/billing-summary`,
    ),

  savePatient: (patientId: string | number | null | undefined, body: unknown) =>
    apiFetchRaw(
      patientId ? `/patients/${encodeURIComponent(String(patientId))}` : "/patients",
      {
        method: patientId ? "PUT" : "POST",
        body: JSON.stringify(body),
      },
    ),

  deletePatient: (patientId: string | number) =>
    apiFetchRaw(`/patients/${encodeURIComponent(String(patientId))}`, {
      method: "DELETE",
    }),

  createAppointment: (body: unknown) =>
    apiFetchRaw("/appointments", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateMedicalHistory: (patientId: string | number, body: unknown) =>
    apiFetchRaw(
      `/patients/${encodeURIComponent(String(patientId))}/medical-history`,
      {
        method: "PUT",
        body: JSON.stringify(body),
      },
    ),
};
