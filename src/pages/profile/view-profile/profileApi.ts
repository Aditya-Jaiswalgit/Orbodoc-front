import { API_ROOT } from "@/config/api";
import {
  isOptionalTenDigitPhone,
  isTenDigitPhone,
  TEN_DIGIT_PHONE_MESSAGE,
} from "@/utils/phoneValidation";
import type {
  AppointmentHistoryItem,
  LocationCity,
  LocationCountry,
  LocationState,
  ProfileData,
  ProfileFormData,
  ProfileResponse,
} from "./types";

export const createInitialFormData = (): ProfileFormData => ({
  full_name: "",
  email: "",
  phone: "",
  country: "India",
  address: "",
  city: "",
  state: "",
  gender: "",
  date_of_birth: "",
  blood_group: "",
  emergency_contact: "",
  emergency_contact_name: "",
  emergency_relation: "",
  allergies: "",
  medical_history: "",
  chronic_conditions: "",
  current_medications: "",
  specialization: "",
  qualification: "",
  registration_number: "",
  experience_years: "",
  consultation_fee: "",
  video_rate_per_minute: "",
  available_days: "",
  available_from: "",
  available_to: "",
  profile_photo_url: "",
});

const getJson = async (response: Response) => response.json().catch(() => ({}));

export async function fetchProfileData(token: string) {
  const response = await fetch(`${API_ROOT}/auth/profile`, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  });

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const result: ProfileResponse = await response.json();
  if (!result.success || !result.data.user) {
    throw new Error(result.message || "Failed to load profile");
  }

  const user = result.data.user;
  let resolvedState = user.state;
  let resolvedCity = user.city;

  const hasNumericState = /^\d+$/.test(String(user.state || "").trim());
  const hasNumericCity = /^\d+$/.test(String(user.city || "").trim());

  if (hasNumericState || hasNumericCity) {
    try {
      const states = await fetchLocationStates();
      const matchedState = states.find(
        (state) =>
          String(state.id) === String(user.state || "").trim() ||
          state.state_name.toLowerCase() === String(user.state || "").trim().toLowerCase(),
      );

      if (matchedState) {
        resolvedState = matchedState.state_name;

        if (hasNumericCity) {
          const cities = await fetchLocationCities(String(matchedState.id));
          const matchedCity = cities.find(
            (city) => String(city.id) === String(user.city || "").trim(),
          );
          if (matchedCity) resolvedCity = matchedCity.city_name;
        }
      }
    } catch (locationError) {
      console.warn("Unable to resolve profile location names:", locationError);
    }
  }

  return {
    ...user,
    state: resolvedState,
    city: resolvedCity,
    consultation_fee: user.consultation_fee || 0,
    experience_years: user.experience_years ?? null,
    registration_number: user.registration_number ?? null,
    video_rate_per_minute: user.video_rate_per_minute ?? null,
    doctor_type: user.doctor_type ?? null,
    marketplace_status: user.marketplace_status ?? null,
    is_doctor: Number(user.is_doctor ?? 0) === 1,
    is_video_enabled: Number(user.is_video_enabled ?? 0) === 1,
  } as ProfileData;
}

export async function saveVideoCallingAvailability(
  token: string,
  isVideoEnabled: boolean,
) {
  const response = await fetch(`${API_ROOT}/auth/profile`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ is_video_enabled: isVideoEnabled ? 1 : 0 }),
  });

  const result = await getJson(response);
  if (!response.ok || !result?.success) {
    throw new Error(
      result?.message || "Failed to update video calling availability",
    );
  }

  return isVideoEnabled;
}

export async function fetchDoctorAppointments(token: string, doctorId: number) {
  const response = await fetch(`${API_ROOT}/appointments?page=1&limit=10&doctor_id=${doctorId}`, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  });

  const result = await getJson(response);
  if (!response.ok) {
    throw new Error(result?.message || "Failed to load consultation history");
  }

  const rows =
    result?.data?.appointments || result?.appointments || result?.data?.data || result?.data || [];

  return Array.isArray(rows) ? (rows as AppointmentHistoryItem[]) : [];
}

export async function fetchLocationCountries() {
  const response = await fetch(`${API_ROOT}/location/countries`);
  const result = await getJson(response);
  if (!response.ok) {
    throw new Error(result?.message || "Failed to load countries");
  }
  return Array.isArray(result?.data) ? (result.data as LocationCountry[]) : [];
}

export async function fetchLocationStates() {
  const response = await fetch(`${API_ROOT}/location/states`);
  const result = await getJson(response);
  if (!response.ok) {
    throw new Error(result?.message || "Failed to load states");
  }
  return Array.isArray(result?.data) ? (result.data as LocationState[]) : [];
}

export async function fetchLocationCities(stateId: string | number) {
  const response = await fetch(`${API_ROOT}/location/cities/${encodeURIComponent(String(stateId))}`);
  const result = await getJson(response);
  if (!response.ok) {
    throw new Error(result?.message || "Failed to load cities");
  }
  return Array.isArray(result?.data) ? (result.data as LocationCity[]) : [];
}

export function buildProfileUpdatePayload(
  formData: ProfileFormData,
  options: {
    isDoctorRole: boolean;
    isIndependentDoctor: boolean;
    isProfessionalRole: boolean;
    isPatientRole: boolean;
  },
) {
  if (!formData.full_name.trim()) {
    throw new Error("Full name is required.");
  }

  if (!isTenDigitPhone(formData.phone)) {
    throw new Error(TEN_DIGIT_PHONE_MESSAGE);
  }
  if (options.isPatientRole && !isOptionalTenDigitPhone(formData.emergency_contact)) {
    throw new Error(TEN_DIGIT_PHONE_MESSAGE);
  }

  if (options.isProfessionalRole) {
    if (!formData.specialization.trim()) throw new Error("Specialization is required.");
    if (!formData.qualification.trim()) throw new Error("Qualification is required.");
    if (!formData.registration_number.trim()) throw new Error("Registration number is required.");
  }

  const experience = Number(formData.experience_years || 0);
  if (options.isProfessionalRole && (!Number.isFinite(experience) || experience < 0 || experience > 60)) {
    throw new Error("Experience must be between 0 and 60 years.");
  }

  const consultationFee = Number(formData.consultation_fee || 0);
  if (options.isDoctorRole && (!Number.isFinite(consultationFee) || consultationFee < 0)) {
    throw new Error("Consultation fee cannot be negative.");
  }

  if (options.isProfessionalRole && formData.available_days.trim()) {
    const validDays = new Set(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
    const days = formData.available_days.split(",").map((day) => day.trim());
    if (days.some((day) => !validDays.has(day))) {
      throw new Error("Available days must use Mon, Tue, Wed, Thu, Fri, Sat or Sun.");
    }
  }

  const updatePayload: Record<string, unknown> = {
    full_name: formData.full_name,
    phone: formData.phone,
    address: formData.address,
    profile_photo_url: formData.profile_photo_url || null,
  };

  if (options.isPatientRole) {
    Object.assign(updatePayload, {
      city: formData.city || null,
      state: formData.state || null,
      gender: formData.gender || null,
      date_of_birth: formData.date_of_birth || null,
      blood_group: formData.blood_group || null,
      emergency_contact: formData.emergency_contact || null,
      emergency_contact_name: formData.emergency_contact_name || null,
      emergency_relation: formData.emergency_relation || null,
      allergies: formData.allergies || null,
      medical_history: formData.medical_history || null,
      chronic_conditions: formData.chronic_conditions || null,
      current_medications: formData.current_medications || null,
    });
  }

  if (options.isProfessionalRole) {
    Object.assign(updatePayload, {
      specialization: formData.specialization || null,
      qualification: formData.qualification || null,
      registration_number: formData.registration_number || null,
      experience_years: formData.experience_years ? parseInt(formData.experience_years, 10) : null,
      available_days: formData.available_days || null,
    });
  }

  if (options.isDoctorRole) {
    Object.assign(updatePayload, {
      consultation_fee: formData.consultation_fee ? parseInt(formData.consultation_fee, 10) : 0,
    });
  }

  if (options.isIndependentDoctor) {
    Object.assign(updatePayload, {
      country: formData.country || null,
      state: formData.state || null,
      city: formData.city || null,
      available_from: formData.available_from || null,
      available_to: formData.available_to || null,
    });
  }

  return updatePayload;
}

export async function saveProfileData(
  token: string,
  formData: ProfileFormData,
  options: {
    isDoctorRole: boolean;
    isIndependentDoctor: boolean;
    isProfessionalRole: boolean;
    isPatientRole: boolean;
  },
) {
  const updatePayload = buildProfileUpdatePayload(formData, options);
  const response = await fetch(`${API_ROOT}/auth/profile`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(updatePayload),
  });

  const result = await getJson(response);
  if (!response.ok || !result.success) {
    throw new Error(result?.message || `HTTP error! status: ${response.status}`);
  }

  return updatePayload;
}

export async function uploadProfilePhoto(token: string, file: File) {
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  if (!allowedTypes.includes(file.type)) {
    throw new Error("Only JPG, PNG or WEBP files are allowed.");
  }

  if (file.size > 2 * 1024 * 1024) {
    throw new Error("Profile photo size must be 2MB or less.");
  }

  const uploadData = new FormData();
  uploadData.append("pic", file);

  const response = await fetch(`${API_ROOT}/staff/upload_profile`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: uploadData,
  });

  const result = await response.json();
  if (!response.ok || !result?.status || !result?.profile_photo_url) {
    throw new Error(result?.msg || "Failed to upload profile photo");
  }

  return String(result.profile_photo_url);
}
