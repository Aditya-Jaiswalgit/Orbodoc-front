import { API_ROOT } from "@/config/api";

export async function fetchAppointmentsList(query: string, token: string) {
  const response = await fetch(`${API_ROOT}/appointments?${query}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });
  return response.json();
}

export async function fetchTodayAppointments(
  clinicId: number | null | undefined,
  token: string,
) {
  const query = clinicId ? `?clinic_id=${encodeURIComponent(String(clinicId))}` : "";
  const response = await fetch(
    `${API_ROOT}/appointments/today${query}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    },
  );
  return response.json();
}
