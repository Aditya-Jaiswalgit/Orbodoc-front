import { apiFetchRaw } from "@/services/api/http";

export const receptionistAppointmentService = {
  listPatients: (query: string) =>
    apiFetchRaw(`/patients${query ? `?${query}` : ""}`),

  listDoctors: (query: string) =>
    apiFetchRaw(`/staff/doctors${query ? `?${query}` : ""}`),

  listAppointments: (query: string) =>
    apiFetchRaw(`/appointments?${query}`),

  getAppointment: (appointmentId: string | number) =>
    apiFetchRaw(`/appointments/${encodeURIComponent(String(appointmentId))}`),

  createAppointment: (body: unknown) =>
    apiFetchRaw("/appointments", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateAppointmentStatus: (appointmentId: string | number, status: string) =>
    apiFetchRaw(
      `/appointments/${encodeURIComponent(String(appointmentId))}/status`,
      {
        method: "PUT",
        body: JSON.stringify({ status }),
      },
    ),

  deleteAppointment: (appointmentId: string | number) =>
    apiFetchRaw(`/appointments/${encodeURIComponent(String(appointmentId))}`, {
      method: "DELETE",
    }),
};
