import { apiRequest } from "@/services/api/client";

export type MasterEntitySlug =
  | "departments"
  | "specializations"
  | "designations"
  | "billing-categories"
  | "services"
  | "consultation-types"
  | "facility-categories";

export interface DoctorConsultationFeeItem {
  consultation_type_id: number;
  code?: string | null;
  name: string;
  description?: string | null;
  fee_type: "percent" | "fixed";
  fee_value: number;
  default_fee: number;
  default_duration_min: number;
  default_validity_days: number | null;
  is_enabled: boolean;
  is_custom: boolean;
  fee: number;
  duration_min: number;
  validity_days: number | null;
}

export interface DoctorConsultationFeeResponse {
  doctor_id: number;
  clinic_id: number | null;
  base_fee: number;
  has_custom_config: boolean;
  items: DoctorConsultationFeeItem[];
}

export interface MasterDataItem {
  id: number;
  clinic_id?: number | null;
  is_global?: boolean;
  is_shared_from_parent?: boolean;
  entity_type?: "clinic" | "hospital";
  name: string;
  code?: string | null;
  service_code?: string | null;
  dept_type?: "clinical" | "diagnostic" | "support" | "administrative";
  department_id?: number | null;
  department_name?: string | null;
  billing_category_id?: number | null;
  billing_category_name?: string | null;
  default_price?: number | string;
  tax_percent?: number | string;
  default_duration_min?: number;
  fee_type?: "percent" | "fixed";
  fee_value?: number | string;
  validity_days?: number | null;
  sort_order?: number;
  description?: string | null;
  is_active: number | boolean;
}

export const masterDataService = {
  async list(
    slug: MasterEntitySlug,
    params?: { clinicId?: number | string | null; search?: string; includeInactive?: boolean; entityType?: string },
  ): Promise<MasterDataItem[]> {
    const qp = new URLSearchParams();
    if (params?.clinicId) qp.set("clinic_id", String(params.clinicId));
    if (params?.search?.trim()) qp.set("search", params.search.trim());
    if (params?.includeInactive) qp.set("include_inactive", "1");
    if (params?.entityType && params.entityType !== "all") qp.set("entity_type", params.entityType);
    const qs = qp.toString() ? `?${qp.toString()}` : "";
    const data = await apiRequest<MasterDataItem[]>(`/master-data/${slug}${qs}`);
    return Array.isArray(data) ? data : [];
  },

  async create(slug: MasterEntitySlug, payload: Record<string, unknown>): Promise<MasterDataItem> {
    return await apiRequest<MasterDataItem>(`/master-data/${slug}`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async update(slug: MasterEntitySlug, id: number, payload: Record<string, unknown>): Promise<MasterDataItem> {
    return await apiRequest<MasterDataItem>(`/master-data/${slug}/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  async deactivate(slug: MasterEntitySlug, id: number): Promise<void> {
    await apiRequest(`/master-data/${slug}/${id}`, { method: "DELETE" });
  },

  async getDoctorConsultationFees(params: {
    doctorId: number | string;
    clinicId?: number | string | null;
    includeDisabled?: boolean;
  }): Promise<DoctorConsultationFeeResponse> {
    const qp = new URLSearchParams();
    qp.set("doctor_id", String(params.doctorId));
    if (params.clinicId) qp.set("clinic_id", String(params.clinicId));
    if (params.includeDisabled) qp.set("include_disabled", "1");
    return await apiRequest<DoctorConsultationFeeResponse>(
      `/master-data/doctor-consultation-fees?${qp.toString()}`,
    );
  },

  async saveDoctorConsultationFees(
    doctorId: number | string,
    payload: {
      clinic_id?: number | string | null;
      reset_to_default?: boolean;
      items?: Array<{
        consultation_type_id: number;
        fee: number;
        duration_min?: number | null;
        validity_days?: number | null;
        is_enabled: boolean;
      }>;
    },
  ): Promise<DoctorConsultationFeeResponse> {
    return await apiRequest<DoctorConsultationFeeResponse>(
      `/master-data/doctor-consultation-fees/${encodeURIComponent(String(doctorId))}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      },
    );
  },
};
