import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "@/hooks/use-toast";
import type {
  LocationCity,
  LocationCountry,
  LocationState,
  ProfileData,
  ProfileFormData,
} from "./types";
import { getAuthToken, normalizeProfilePhotoUrl } from "./utils";
import {
  createInitialFormData,
  fetchLocationCities,
  fetchLocationCountries,
  fetchLocationStates,
  fetchProfileData,
  saveProfileData,
  saveVideoCallingAvailability,
  uploadProfilePhoto,
} from "./profileApi";
import { useProfilePhotoPreview } from "./useProfilePhotoPreview";
import {
  isOptionalTenDigitPhone,
  isTenDigitPhone,
  TEN_DIGIT_PHONE_MESSAGE,
} from "@/utils/phoneValidation";

export function useViewProfile() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUpdatingVideoCalling, setIsUpdatingVideoCalling] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [formData, setFormData] = useState<ProfileFormData>(createInitialFormData());
  const [countries, setCountries] = useState<LocationCountry[]>([]);
  const [states, setStates] = useState<LocationState[]>([]);
  const [cities, setCities] = useState<LocationCity[]>([]);
  const [locationsLoading, setLocationsLoading] = useState(false);
  const [citiesLoading, setCitiesLoading] = useState(false);
  const [selectedStateId, setSelectedStateId] = useState<string>("");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof ProfileFormData, string>>>({});

  const sessionRole = String(
    sessionStorage.getItem("role") ||
      JSON.parse(sessionStorage.getItem("user") || "null")?.role ||
      JSON.parse(sessionStorage.getItem("user") || "null")?.roleName ||
      "",
  )
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

  const normalizedRole = String(profileData?.role_name || "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_") || sessionRole;

  const isProfessionalRole = useMemo(
    () => new Set(["doctor", "pharmacist", "nurse", "receptionist", "accountant"]).has(normalizedRole),
    [normalizedRole],
  );
  const isDoctorRole = normalizedRole === "doctor";
  const canManageVideoCalling =
    isDoctorRole || Number(profileData?.is_doctor ?? 0) === 1;
  const isPatientRole = normalizedRole === "patient";
  const isIndependentDoctor =
    String(profileData?.doctor_type || "").trim().toLowerCase() === "independent_doctor";

  const { photoError, photoPreviewUrl, setPhotoError } = useProfilePhotoPreview(
    formData.profile_photo_url,
  );

  const avatarSrc =
    photoPreviewUrl ||
    normalizeProfilePhotoUrl(
      formData.profile_photo_url,
    );

  const populateForm = (profile: ProfileData) => {
    setFormData({
      full_name: profile.full_name || "",
      email: profile.email || "",
      phone: profile.phone || "",
      country: profile.country || "India",
      address: profile.address || "",
      city: profile.city || "",
      state: profile.state || "",
      gender: profile.gender || "",
      date_of_birth: profile.date_of_birth ? String(profile.date_of_birth).slice(0, 10) : "",
      blood_group: profile.blood_group || "",
      emergency_contact: profile.emergency_contact || "",
      emergency_contact_name: profile.emergency_contact_name || "",
      emergency_relation: profile.emergency_relation || "",
      allergies: profile.allergies || "",
      medical_history: profile.medical_history || "",
      chronic_conditions: profile.chronic_conditions || "",
      current_medications: profile.current_medications || "",
      specialization: profile.specialization || "",
      qualification: profile.qualification || "",
      registration_number: profile.registration_number || "",
      experience_years: profile.experience_years?.toString() || "",
      consultation_fee: profile.consultation_fee?.toString() || "",
      video_rate_per_minute: profile.video_rate_per_minute?.toString() || "",
      available_days: profile.available_days || "",
      available_from: profile.available_from ? String(profile.available_from).slice(0, 5) : "",
      available_to: profile.available_to ? String(profile.available_to).slice(0, 5) : "",
      profile_photo_url: profile.profile_photo_url || "",
    });
  };

  useEffect(() => {
    void fetchProfile();
  }, []);

  useEffect(() => {
    const handleProfileUpdated = (event: Event) => {
      const detail = (
        event as CustomEvent<{ isVideoCallingEnabled?: boolean }>
      ).detail;
      if (typeof detail?.isVideoCallingEnabled !== "boolean") return;
      setProfileData((current) =>
        current
          ? {
              ...current,
              is_video_enabled: detail.isVideoCallingEnabled,
            }
          : current,
      );
    };

    window.addEventListener("orbodoc:profile-updated", handleProfileUpdated);
    return () =>
      window.removeEventListener(
        "orbodoc:profile-updated",
        handleProfileUpdated,
      );
  }, []);

  useEffect(() => {
    if (!isPatientRole && !isIndependentDoctor) return;
    void loadLocationData();
  }, [isPatientRole, isIndependentDoctor]);

  useEffect(() => {
    if ((!isPatientRole && !isIndependentDoctor) || !states.length || !profileData?.state) return;
    const match = states.find(
      (item) => item.state_name.toLowerCase() === String(profileData.state || "").trim().toLowerCase(),
    );
    if (match) {
      setSelectedStateId(String(match.id));
    }
  }, [isPatientRole, isIndependentDoctor, profileData?.state, states]);

  useEffect(() => {
    if (!selectedStateId) {
      setCities([]);
      return;
    }
    void loadCities(selectedStateId);
  }, [selectedStateId]);

  const loadLocationData = async () => {
    setLocationsLoading(true);
    try {
      const [countryRows, stateRows] = await Promise.all([
        fetchLocationCountries(),
        fetchLocationStates(),
      ]);
      setCountries(countryRows);
      setStates(stateRows);
    } catch (error) {
      console.error("Error loading locations:", error);
    } finally {
      setLocationsLoading(false);
    }
  };

  const loadCities = async (stateId: string) => {
    setCitiesLoading(true);
    try {
      const rows = await fetchLocationCities(stateId);
      setCities(rows);
    } catch (error) {
      console.error("Error loading cities:", error);
      setCities([]);
    } finally {
      setCitiesLoading(false);
    }
  };

  const fetchProfile = async () => {
    setIsLoading(true);
    const token = getAuthToken();
    if (!token) {
      toast({ title: "Error", description: "No authentication token found", variant: "destructive" });
      setIsLoading(false);
      return;
    }
    try {
      const profile = await fetchProfileData(token);
      setProfileData(profile);
      populateForm(profile);
    } catch (error) {
      console.error("Error fetching profile:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load profile data",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdate = async () => {
    if (isSaving) return;
    const errors: Partial<Record<keyof ProfileFormData, string>> = {};
    if (!formData.full_name.trim()) errors.full_name = "Full name is required.";
    if (!isTenDigitPhone(formData.phone)) {
      errors.phone = TEN_DIGIT_PHONE_MESSAGE;
    }
    if (isPatientRole && !isOptionalTenDigitPhone(formData.emergency_contact)) {
      errors.emergency_contact = TEN_DIGIT_PHONE_MESSAGE;
    }
    if ((isPatientRole || isIndependentDoctor) && !formData.country.trim()) errors.country = "Country is required.";
    if ((isPatientRole || isIndependentDoctor) && !formData.state.trim()) errors.state = "State is required.";
    if ((isPatientRole || isIndependentDoctor) && !formData.city.trim()) errors.city = "City is required.";
    if (isProfessionalRole && !formData.specialization.trim()) errors.specialization = "Specialization is required.";
    if (isProfessionalRole && !formData.qualification.trim()) errors.qualification = "Qualification is required.";
    if (isProfessionalRole && !formData.registration_number.trim()) errors.registration_number = "Registration number is required.";
    const experience = Number(formData.experience_years || 0);
    if (isProfessionalRole && (!Number.isFinite(experience) || experience < 0 || experience > 60)) errors.experience_years = "Experience must be between 0 and 60 years.";
    if (isDoctorRole && Number(formData.consultation_fee || 0) < 0) errors.consultation_fee = "Consultation fee cannot be negative.";
    if (isProfessionalRole && formData.available_days.trim()) {
      const validDays = new Set(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
      if (formData.available_days.split(",").map((day) => day.trim()).some((day) => !validDays.has(day))) errors.available_days = "Use only Mon, Tue, Wed, Thu, Fri, Sat or Sun.";
    }
    if (isIndependentDoctor && !formData.available_from) errors.available_from = "Available from time is required.";
    if (isIndependentDoctor && !formData.available_to) errors.available_to = "Available to time is required.";
    if (isIndependentDoctor && formData.available_from && formData.available_to && formData.available_from >= formData.available_to) {
      errors.available_to = "Available to time must be later than available from time.";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      toast({
        title: "Check profile details",
        description: Object.values(errors)[0] || "Please correct the highlighted field.",
        variant: "destructive",
      });
      return;
    }
    const token = getAuthToken();
    if (!token) {
      toast({ title: "Error", description: "No authentication token found", variant: "destructive" });
      return;
    }
    setIsSaving(true);
    try {
      await saveProfileData(token, formData, {
        isDoctorRole,
        isIndependentDoctor,
        isProfessionalRole,
        isPatientRole,
      });
      const refreshedProfile = await fetchProfileData(token);
      setProfileData(refreshedProfile);
      populateForm(refreshedProfile);
      window.dispatchEvent(new CustomEvent("orbodoc:profile-updated"));
      setIsEditing(false);
      toast({ title: "Success!", description: "Profile updated successfully" });
    } catch (error) {
      console.error("Error updating profile:", error);
      const message =
        error instanceof Error ? error.message : "Failed to update profile";
      toast({
        title: message.includes("10-digit") ? "Invalid Number" : "Error",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    if (profileData) populateForm(profileData);
    setIsEditing(false);
    setFieldErrors({});
  };

  const handleVideoCallingChange = async (enabled: boolean) => {
    if (!profileData || isUpdatingVideoCalling || !canManageVideoCalling) return;
    const token = getAuthToken();
    if (!token) {
      toast({
        title: "Error",
        description: "No authentication token found",
        variant: "destructive",
      });
      return;
    }

    setIsUpdatingVideoCalling(true);
    try {
      await saveVideoCallingAvailability(token, enabled);
      setProfileData((current) =>
        current ? { ...current, is_video_enabled: enabled } : current,
      );
      window.dispatchEvent(
        new CustomEvent("orbodoc:profile-updated", {
          detail: { isVideoCallingEnabled: enabled },
        }),
      );
      toast({
        title: enabled ? "Video calling enabled" : "Video calling disabled",
        description: enabled
          ? "Patients can now book video consultations with you."
          : "Video consultation booking is now unavailable.",
      });
    } catch (error) {
      toast({
        title: "Unable to update video calling",
        description:
          error instanceof Error
            ? error.message
            : "Failed to update video calling availability",
        variant: "destructive",
      });
    } finally {
      setIsUpdatingVideoCalling(false);
    }
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name } = event.target;
    if (name === "email") return;
    const isPhoneField = name === "phone" || name === "emergency_contact";
    const value = isPhoneField
      ? event.target.value.replace(/\D/g, "").slice(0, 10)
      : event.target.value;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => {
      if (name === "phone") {
        return {
          ...prev,
          phone:
            value && !isTenDigitPhone(value)
              ? TEN_DIGIT_PHONE_MESSAGE
              : undefined,
        };
      }
      if (name === "emergency_contact") {
        return {
          ...prev,
          emergency_contact:
            value && !isOptionalTenDigitPhone(value)
              ? TEN_DIGIT_PHONE_MESSAGE
              : undefined,
        };
      }
      return { ...prev, [name]: undefined };
    });
  };

  const handleFieldChange = (name: keyof ProfileFormData, value: string) => {
    if (name === "email") return;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleStateChange = (stateId: string) => {
    const selectedState = states.find((item) => String(item.id) === stateId);
    setSelectedStateId(stateId);
    setFormData((prev) => ({
      ...prev,
      state: selectedState?.state_name || "",
      city: "",
    }));
  };

  const handleCityChange = (cityId: string) => {
    const selectedCity = cities.find((item) => String(item.id) === cityId);
    setFormData((prev) => ({
      ...prev,
      city: selectedCity?.city_name || "",
    }));
  };

  const handleProfilePhotoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const token = getAuthToken();
    if (!token) return;
    setIsUploadingPhoto(true);
    setPhotoError("");
    try {
      const profilePhotoPath = await uploadProfilePhoto(token, file);
      setFormData((prev) => ({ ...prev, profile_photo_url: profilePhotoPath }));
      toast({ title: "Success", description: "Profile photo uploaded successfully" });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to upload profile photo";
      setPhotoError(message);
      toast({ title: "Error", description: message, variant: "destructive" });
    } finally {
      setIsUploadingPhoto(false);
      event.target.value = "";
    }
  };

  const handleProfilePhotoRemove = () => {
    const isNewSelection = Boolean(
      formData.profile_photo_url &&
      formData.profile_photo_url !== (profileData?.profile_photo_url || ""),
    );
    setFormData((prev) => ({
      ...prev,
      profile_photo_url: isNewSelection ? (profileData?.profile_photo_url || "") : "",
    }));
    setPhotoError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return {
    avatarSrc,
    fileInputRef,
    formData,
    fieldErrors,
    isDoctorRole,
    canManageVideoCalling,
    isEditing,
    isIndependentDoctor,
    isLoading,
    isPatientRole,
    isProfessionalRole,
    isSaving,
    isUpdatingVideoCalling,
    isUploadingPhoto,
    photoError,
    profileData,
    handleCancel,
    handleChange,
    handleFieldChange,
    handleCityChange,
    handleProfilePhotoUpload,
    handleProfilePhotoRemove,
    handleStateChange,
    handleUpdate,
    handleVideoCallingChange,
    refetchProfile: fetchProfile,
    cities,
    citiesLoading,
    countries,
    setIsEditing,
    selectedStateId,
    states,
    locationsLoading,
  };
}
