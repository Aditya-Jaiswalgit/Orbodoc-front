import { apiRequest } from "@/services/api/client";

interface ApiResponse<T> {
  status: boolean;
  msg?: string;
  result: T;
  error?: string;
}

export interface PlanFeatureRow {
  id: number;
  plan_id: number;
  sys_obj_id: number;
  is_enabled: number;
}

export interface PlanFeaturePayload {
  plan_id: number;
  sys_obj_id: number;
  is_enabled: number;
}

export async function fetchPlanFeatures() {
  return apiRequest<ApiResponse<PlanFeatureRow[]>>("/planFeatures/");
}

export async function fetchPlanFeatureById(id: string | number) {
  return apiRequest<ApiResponse<PlanFeatureRow>>(`/planFeatures/${encodeURIComponent(String(id))}`);
}

export async function createPlanFeature(payload: PlanFeaturePayload) {
  return apiRequest<ApiResponse<unknown>>("/planFeatures/add", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updatePlanFeature(id: string | number, payload: PlanFeaturePayload) {
  return apiRequest<ApiResponse<unknown>>(`/planFeatures/update/${encodeURIComponent(String(id))}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function deletePlanFeature(id: string | number) {
  return apiRequest<ApiResponse<unknown>>(`/planFeatures/delete/${encodeURIComponent(String(id))}`, {
    method: "DELETE",
  });
}
