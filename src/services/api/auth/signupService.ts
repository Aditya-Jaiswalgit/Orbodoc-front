import { API_ROOT } from "@/config/api";

export class SignupApiError extends Error {
  code?: string;
  field?: string;

  constructor(result: { message?: string; code?: string; field?: string }, fallback: string) {
    super(result?.message || fallback);
    this.name = "SignupApiError";
    this.code = result?.code;
    this.field = result?.field;
  }
}

export async function fetchCountries() {
  const response = await fetch(`${API_ROOT}/location/countries`);
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result?.message || "Failed to load countries");
  return Array.isArray(result?.data) ? result.data : [];
}

export async function fetchStates(countryId?: string) {
  const query = countryId
    ? `?country_id=${encodeURIComponent(countryId)}`
    : "";
  const response = await fetch(`${API_ROOT}/location/states${query}`);
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result?.message || "Failed to load states");
  return Array.isArray(result?.data) ? result.data : [];
}

export async function fetchFacilityCategories(entityType: "clinic" | "hospital") {
  const response = await fetch(
    `${API_ROOT}/master-data/facility-categories?entity_type=${encodeURIComponent(entityType)}`,
  );
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result?.message || "Failed to load facility categories");
  return Array.isArray(result?.data) ? result.data : [];
}

export async function fetchCities(stateId: string) {
  const response = await fetch(
    `${API_ROOT}/location/cities/${encodeURIComponent(stateId)}`,
  );
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result?.message || "Failed to load cities");
  return Array.isArray(result?.data) ? result.data : [];
}

export async function sendStaffOtp(email: string) {
  const response = await fetch(`${API_ROOT}/staff/otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result?.message || "Failed to send OTP");
  return result;
}

export async function verifyStaffOtp(email: string, otp: string) {
  const response = await fetch(`${API_ROOT}/staff/verify-otp`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, otp }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result?.message || "OTP verification failed");
  return result;
}

export async function resetAuthPassword(token: string, newPassword: string) {
  const response = await fetch(`${API_ROOT}/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, newPassword }),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result?.message || "Failed to reset password");
  return result;
}

export async function registerClinic(payload: Record<string, unknown>) {
  const response = await fetch(`${API_ROOT}/register/clinic`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const isDuplicate = response.status === 409 || /already exists|already registered/i.test(result?.message || "");
    throw new SignupApiError(
      isDuplicate
        ? { ...result, code: result?.code || "DUPLICATE_ENTRY", field: result?.field || "clinic_email" }
        : result,
      "Failed to register clinic",
    );
  }
  return result;
}

export async function registerAdmin(payload: Record<string, unknown>) {
  const response = await fetch(`${API_ROOT}/register/admin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const isDuplicate = response.status === 409 || /already exists|already registered/i.test(result?.message || "");
    throw new SignupApiError(
      isDuplicate
        ? { ...result, code: result?.code || "DUPLICATE_ENTRY", field: result?.field || "email" }
        : result,
      "Failed to register admin",
    );
  }
  return result;
}
