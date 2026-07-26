export const getAuthToken = () =>
  sessionStorage.getItem("token") ||
  sessionStorage.getItem("accessToken") ||
  sessionStorage.getItem("authToken");

export const getRoleDisplayName = (role: string) => {
  const names: Record<string, string> = {
    super_admin: "Super Admin",
    clinic_admin: "Clinic Admin",
    doctor: "Doctor",
    receptionist: "Receptionist",
    pharmacist: "Pharmacist",
    lab_technician: "Lab Technician",
    accountant: "Accountant",
    nurse: "Nurse",
    patient: "Patient",
  };
  return names[role] || role;
};

export const getInitials = (name: string) => {
  if (!name) return "U";
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
};

export const formatDate = (dateString: string) => {
  if (!dateString) return "Not available";
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
};

export const formatAvailableDays = (days: string | null) => {
  if (!days) return "Not specified";
  const dayMap: Record<string, string> = {
    Mon: "Monday",
    Tue: "Tuesday",
    Wed: "Wednesday",
    Thu: "Thursday",
    Fri: "Friday",
    Sat: "Saturday",
    Sun: "Sunday",
  };
  return days
    .split(",")
    .map((day) => dayMap[day.trim()] || day.trim())
    .join(", ");
};

export const normalizeProfilePhotoUrl = (value?: string | null) => {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (raw === "/profile" || raw.startsWith("/profile/")) return "";
  const isAbsoluteWebUrl = /^https?:\/\//i.test(raw);
  const isDataOrBlob = /^(data:image\/|blob:)/i.test(raw);
  const isLikelyImagePath = /\.(png|jpe?g|gif|webp|svg)(\?.*)?$/i.test(raw);
  if (isAbsoluteWebUrl || isDataOrBlob || isLikelyImagePath) {
    return raw;
  }
  return "";
};
