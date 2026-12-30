import { apiRequest } from "@/services/api/client";

export type ApiUser = {
  id: string;
  clinic_id?: string | null;
  clinic_name?: string | null;
  employee_code?: string | null;
  email: string;
  role: string;
  full_name: string;
  phone: string | null;
  address?: string | null;
  department?: string | null;
  department_id?: number | null;
  department_name?: string | null;
  designation_id?: number | null;
  designation_name?: string | null;
  department_ids?: number[];
  specialization?: string | null;
  qualification?: string | null;
  registration_number?: string | null;
  experience_years?: number | null;
  consultation_fee?: number | null;
  available_days?: string | null;
  is_doctor?: number | boolean | null;
  is_active: boolean;
  created_at: string;
};

export type StaffDoctor = {
  id: string;
  full_name: string;
  specialization?: string | null;
  consultation_fee?: number | null;
  available_days?: string | null;
};

type StaffApiRow = {
  id?: unknown;
  clinic_id?: unknown;
  clinic_name?: unknown;
  employee_code?: unknown;
  email?: unknown;
  role_name?: unknown;
  full_name?: unknown;
  phone?: unknown;
  address?: unknown;
  department?: unknown;
  department_id?: unknown;
  department_name?: unknown;
  designation_id?: unknown;
  designation_name?: unknown;
  department_ids?: unknown;
  specialization?: unknown;
  qualification?: unknown;
  registration_number?: unknown;
  experience_years?: unknown;
  consultation_fee?: unknown;
  available_days?: unknown;
  is_doctor?: unknown;
  is_active?: unknown;
  created_at?: unknown;
};

type StaffListEnvelope = {
  data?: StaffApiRow[] | { data?: StaffApiRow[] };
} & Record<string, unknown>;

function extractRows(
  response: StaffListEnvelope,
): StaffApiRow[] {
  if (Array.isArray(response?.data)) {
    return response.data;
  }

  const nestedData =
    response?.data && typeof response.data === "object"
      ? response.data.data
      : undefined;

  if (Array.isArray(nestedData)) {
    return nestedData;
  }

  return [];
}

function mapStaffRowToApiUser(item: StaffApiRow, fallbackRoleName = ""): ApiUser {
  return {
    id: String(item.id ?? ""),
    clinic_id: item.clinic_id == null ? null : String(item.clinic_id),
    clinic_name: item.clinic_name == null ? null : String(item.clinic_name),
    employee_code: item.employee_code == null ? null : String(item.employee_code),
    email: String(item.email ?? ""),
    role: String(item.role_name ?? fallbackRoleName ?? ""),
    full_name: String(item.full_name ?? ""),
    phone: item.phone == null ? null : String(item.phone),
    address: item.address == null ? null : String(item.address),
    department: item.department == null ? null : String(item.department),
    department_id: item.department_id == null ? null : Number(item.department_id),
    department_name: item.department_name == null ? null : String(item.department_name),
    designation_id: item.designation_id == null ? null : Number(item.designation_id),
    designation_name: item.designation_name == null ? null : String(item.designation_name),
    department_ids: Array.isArray(item.department_ids) ? item.department_ids.map(Number).filter((n) => n > 0) : [],
    specialization:
      item.specialization == null ? null : String(item.specialization),
    qualification:
      item.qualification == null ? null : String(item.qualification),
    registration_number:
      item.registration_number == null ? null : String(item.registration_number),
    experience_years:
      item.experience_years == null ? null : Number(item.experience_years),
    consultation_fee:
      item.consultation_fee == null ? null : Number(item.consultation_fee),
    available_days:
      item.available_days == null ? null : String(item.available_days),
    is_doctor:
      typeof item.is_doctor === "boolean" || typeof item.is_doctor === "number"
        ? item.is_doctor
        : null,
    is_active: Boolean(item.is_active),
    created_at: String(item.created_at ?? ""),
  };
}

export async function fetchUsersByRole(
  role: { roleId: string; roleName: string; clinicId?: string | number | null },
  options?: {
    includeInactive?: boolean;
    status?: "active" | "inactive" | "all";
    search?: string;
  },
): Promise<ApiUser[]> {
  const params = new URLSearchParams();
  params.set("role_id", role.roleId);

  if (role.clinicId != null && String(role.clinicId).trim()) {
    params.set("clinic_id", String(role.clinicId));
  }

  if (options?.status && options.status !== "all") {
    params.set("is_active", options.status === "active" ? "1" : "0");
  } else if (!options?.includeInactive) {
    params.set("is_active", "1");
  }

  if (options?.search?.trim()) {
    params.set("search", options.search.trim());
  }

  const response = await apiRequest<StaffListEnvelope>(
    `/staff?${params.toString()}`,
  );
  const rows = extractRows(response);

  return rows.map((item) => mapStaffRowToApiUser(item, role.roleName));
}

export async function fetchStaffUsers(options?: {
  clinicId?: string | number | null;
  roleId?: string | number | null;
  status?: "active" | "inactive" | "all";
  search?: string;
  forceRefresh?: boolean;
}) {
  const buildParams = (statusOverride?: "active" | "inactive") => {
    const params = new URLSearchParams();
    if (options?.clinicId != null && String(options.clinicId).trim()) {
      params.set("clinic_id", String(options.clinicId));
    }
    if (options?.roleId != null && String(options.roleId).trim()) {
      params.set("role_id", String(options.roleId));
    }
    const status = statusOverride ?? options?.status;
    if (status && status !== "all") {
      params.set("is_active", status === "active" ? "1" : "0");
    }
    if (options?.search?.trim()) {
      params.set("search", options.search.trim());
    }
    if (options?.forceRefresh) {
      params.set("_refresh", String(Date.now()));
    }
    return params;
  };

  let rows: StaffApiRow[] = [];
  if (options?.status === "all") {
    const [activeResponse, inactiveResponse] = await Promise.all([
      apiRequest<StaffListEnvelope>(
        `/staff?${buildParams("active").toString()}`,
      ),
      apiRequest<StaffListEnvelope>(
        `/staff?${buildParams("inactive").toString()}`,
      ),
    ]);
    const activeRows = extractRows(activeResponse);
    const inactiveRows = extractRows(inactiveResponse);
    const merged = [...activeRows, ...inactiveRows];
    const seen = new Set<string>();
    rows = merged.filter((item) => {
      const id = String(item?.id ?? "");
      if (!id || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  } else {
    const response = await apiRequest<StaffListEnvelope>(
      `/staff${buildParams().toString() ? `?${buildParams().toString()}` : ""}`,
    );
    rows = extractRows(response);
  }

  return rows.map((item) => mapStaffRowToApiUser(item));
}

export async function createClinicUser(payload: {
  clinic_id?: string | number | null;
  employee_code?: string | null;
  email: string;
  password: string;
  role: string;
  role_id: string | number;
  full_name: string;
  phone?: string | null;
  address?: string | null;
  department?: string | null;
  department_id?: number | null;
  designation_id?: number | null;
  department_ids?: number[];
  specialization?: string | null;
  qualification?: string | null;
  registration_number?: string | null;
  experience_years?: number | null;
  consultation_fee?: number | null;
  available_days?: string | null;
}) {
  return apiRequest<{ staff?: any; success: boolean; message?: string }>(
    "/staff",
    {
      method: "POST",
      body: JSON.stringify({
        clinic_id: payload.clinic_id ?? undefined,
        employee_code: payload.employee_code ?? null,
        email: payload.email.trim(),
        password: payload.password,
        role_id: Number(payload.role_id),
        full_name: payload.full_name.trim(),
        phone: payload.phone ?? null,
        address: payload.address ?? null,
        department: payload.department ?? null,
        department_id: payload.department_id ?? null,
        designation_id: payload.designation_id ?? null,
        department_ids: payload.department_ids ?? [],
        specialization: payload.specialization ?? null,
        qualification: payload.qualification ?? null,
        registration_number: payload.registration_number ?? null,
        experience_years: payload.experience_years ?? null,
        consultation_fee: payload.consultation_fee ?? 0,
        available_days: payload.available_days ?? null,
      }),
    },
  );
}

export async function createPatientUser(payload: {
  clinic_id?: string | number | null;
  full_name: string;
  phone: string;
  email?: string | null;
  gender?: string | null;
  date_of_birth?: string | null;
  blood_group?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  emergency_contact?: string | null;
  is_portal_enabled?: boolean;
  password?: string | null;
}) {
  return apiRequest<{ patient?: any; success: boolean; message?: string }>(
    "/patients",
    {
      method: "POST",
      body: JSON.stringify({
        clinic_id: payload.clinic_id ?? undefined,
        full_name: payload.full_name.trim(),
        phone: payload.phone.trim(),
        email: payload.email?.trim() || null,
        gender: payload.gender || null,
        date_of_birth: payload.date_of_birth || null,
        blood_group: payload.blood_group || null,
        address: payload.address || null,
        city: payload.city || null,
        state: payload.state || null,
        emergency_contact: payload.emergency_contact || null,
        is_portal_enabled: payload.is_portal_enabled ? 1 : 0,
        password: payload.password || undefined,
      }),
    },
  );
}

export async function updateClinicUser(
  userId: string,
  payload: {
    role_id?: string | number;
    employee_code?: string | null;
    full_name?: string;
    email?: string;
    phone?: string | null;
    address?: string | null;
    department?: string | null;
    department_id?: number | null;
    designation_id?: number | null;
    department_ids?: number[];
    specialization?: string | null;
    qualification?: string | null;
    registration_number?: string | null;
    experience_years?: number | null;
    consultation_fee?: number | null;
    available_days?: string | null;
    is_doctor?: boolean;
    is_active?: boolean;
  },
) {
  const body = JSON.stringify({
    role_id: payload.role_id == null ? undefined : Number(payload.role_id),
    employee_code: payload.employee_code ?? null,
    full_name: payload.full_name,
    email: payload.email,
    phone: payload.phone ?? null,
    address: payload.address ?? null,
    department: payload.department ?? null,
    department_id: payload.department_id ?? null,
    designation_id: payload.designation_id ?? null,
    department_ids: payload.department_ids ?? [],
    specialization: payload.specialization ?? null,
    qualification: payload.qualification ?? null,
    registration_number: payload.registration_number ?? null,
    experience_years: payload.experience_years ?? null,
    consultation_fee: payload.consultation_fee ?? 0,
    available_days: payload.available_days ?? null,
    is_doctor: payload.is_doctor ? 1 : 0,
    is_active: payload.is_active,
  });

  const response = await apiRequest<{ staff?: any }>(
    `/staff/${encodeURIComponent(userId)}`,
    {
      method: "PUT",
      body,
    },
  );

  const staff = response?.staff ?? {};
  return {
    full_name: staff.full_name,
    employee_code: staff.employee_code,
    email: staff.email,
    phone: staff.phone,
    address: staff.address,
    department: staff.department,
    department_id: staff.department_id == null ? null : Number(staff.department_id),
    department_name: staff.department_name ?? null,
    designation_id: staff.designation_id == null ? null : Number(staff.designation_id),
    designation_name: staff.designation_name ?? null,
    department_ids: Array.isArray(staff.department_ids) ? staff.department_ids.map(Number).filter((n: number) => n > 0) : [],
    specialization: staff.specialization,
    qualification: staff.qualification,
    registration_number: staff.registration_number,
    experience_years: staff.experience_years,
    consultation_fee: staff.consultation_fee,
    available_days: staff.available_days,
    is_doctor: staff.is_doctor,
    is_active: staff.is_active,
  } as Partial<ApiUser>;
}

export async function fetchStaffById(userId: string) {
  const response = await apiRequest<{ staff?: any; data?: any; user?: any }>(
    `/staff/${encodeURIComponent(userId)}`,
  );
  const staff =
    response?.staff ??
    response?.data?.staff ??
    response?.data?.user ??
    response?.data ??
    response?.user ??
    {};
  return {
    id: String(staff.id ?? userId),
    clinic_id: staff.clinic_id == null ? null : String(staff.clinic_id),
    clinic_name: staff.clinic_name == null ? null : String(staff.clinic_name),
    employee_code: staff.employee_code == null ? null : String(staff.employee_code),
    email: String(staff.email ?? ""),
    role: String(staff.role_name ?? ""),
    full_name: String(staff.full_name ?? ""),
    phone: staff.phone == null ? null : String(staff.phone),
    address: staff.address == null ? null : String(staff.address),
    department: staff.department == null ? null : String(staff.department),
    department_id: staff.department_id == null ? null : Number(staff.department_id),
    department_name: staff.department_name == null ? null : String(staff.department_name),
    designation_id: staff.designation_id == null ? null : Number(staff.designation_id),
    designation_name: staff.designation_name == null ? null : String(staff.designation_name),
    department_ids: Array.isArray(staff.department_ids) ? staff.department_ids.map(Number).filter((n: number) => n > 0) : [],
    specialization:
      staff.specialization == null ? null : String(staff.specialization),
    qualification:
      staff.qualification == null ? null : String(staff.qualification),
    registration_number:
      staff.registration_number == null
        ? null
        : String(staff.registration_number),
    experience_years:
      staff.experience_years == null ? null : Number(staff.experience_years),
    consultation_fee:
      staff.consultation_fee == null ? null : Number(staff.consultation_fee),
    available_days:
      staff.available_days == null ? null : String(staff.available_days),
    is_doctor: staff.is_doctor ?? 0,
    is_active: Boolean(staff.is_active),
    created_at: String(staff.created_at ?? ""),
  } as ApiUser;
}

export async function fetchDoctorsByClinic(clinicId: string | number) {
  const response = await apiRequest<{ doctors?: any[] }>(
    `/staff/doctors?clinic_id=${encodeURIComponent(String(clinicId))}`,
  );
  const rows = Array.isArray(response?.doctors) ? response.doctors : [];
  return rows.map((item) => ({
    id: String(item.id ?? ""),
    full_name: String(item.full_name ?? ""),
    specialization:
      item.specialization == null ? null : String(item.specialization),
    consultation_fee:
      item.consultation_fee == null ? null : Number(item.consultation_fee),
    available_days:
      item.available_days == null ? null : String(item.available_days),
  })) as StaffDoctor[];
}

export async function resetStaffPassword(userId: string, newPassword: string) {
  const token =
    sessionStorage.getItem("token") ||
    sessionStorage.getItem("token") ||
    sessionStorage.getItem("accessToken") ||
    sessionStorage.getItem("accessToken");

  if (!token) {
    throw new Error("Authentication required. Please login again.");
  }

  return apiRequest<{ success?: boolean; message?: string }>(
    `/staff/${encodeURIComponent(userId)}/reset-password`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ newPassword }),
    },
  );
}

export async function deleteStaff(userId: string) {
  return apiRequest<{ success?: boolean; message?: string }>(
    `/staff/${encodeURIComponent(userId)}`,
    {
      method: "DELETE",
    },
  );
}
