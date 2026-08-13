import { apiFetchRaw } from "@/services/api/http";

const inFlightPatientLists = new Map<string, Promise<Response>>();

const listPatientsOnce = (query: string) => {
  const requestKey = query || "__all__";
  let request = inFlightPatientLists.get(requestKey);

  if (!request) {
    request = apiFetchRaw(`/patients${query ? `?${query}` : ""}`).finally(() => {
      inFlightPatientLists.delete(requestKey);
    });
    inFlightPatientLists.set(requestKey, request);
  }

  // Each consumer gets its own body stream while identical concurrent calls
  // share the same network request.
  return request.then((response) => response.clone());
};

export const patientService = {
  listPatients: listPatientsOnce,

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

  createAppointment: (body: unknown) => {
    if (typeof FormData !== "undefined" && body instanceof FormData) {
      const token =
        sessionStorage.getItem("token") ||
        localStorage.getItem("token") ||
        sessionStorage.getItem("auth_token") ||
        localStorage.getItem("auth_token");
      const { API_ROOT } = require("@/config/api");
      return fetch(`${API_ROOT}/appointments`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body,
      });
    }
    return apiFetchRaw("/appointments", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  updateMedicalHistory: (patientId: string | number, body: unknown) =>
    apiFetchRaw(
      `/patients/${encodeURIComponent(String(patientId))}/medical-history`,
      {
        method: "PUT",
        body: JSON.stringify(body),
      },
    ),
};
