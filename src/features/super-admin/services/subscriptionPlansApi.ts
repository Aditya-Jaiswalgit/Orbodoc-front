import { apiRequest } from "@/services/api/client";

export type PlanType = "single" | "multi";

export interface PlanFeature {
  feature_id?: number;
  is_enabled?: number | boolean;
  sys_obj_id?: number;
  object_name?: string;
}

export interface SubscriptionPlan {
  id: number;
  plan_name: string;
  plan_type: PlanType;
  max_clinics: number | null;
  max_staff: number | null;
  max_patients: number | null;
  price_monthly: number;
  price_yearly: number;
  features?: PlanFeature[];
}

interface ApiResponse<T> {
  status: boolean;
  msg?: string;
  result: T;
  error?: string;
}

export interface SubscriptionPlanPayload {
  plan_name: string;
  plan_type: PlanType;
  max_clinics: number | null;
  max_staff: number | null;
  max_patients: number | null;
  price_monthly: number;
  price_yearly: number;
}

export async function fetchSubscriptionPlans() {
  return apiRequest<ApiResponse<SubscriptionPlan[]>>("/subscriptionPlans/");
}

export async function fetchSubscriptionPlanById(id: string | number) {
  return apiRequest<ApiResponse<SubscriptionPlan>>(`/subscriptionPlans/${encodeURIComponent(String(id))}`);
}

export async function createSubscriptionPlan(payload: SubscriptionPlanPayload) {
  return apiRequest<ApiResponse<unknown>>("/subscriptionPlans/add", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateSubscriptionPlan(id: string | number, payload: SubscriptionPlanPayload) {
  return apiRequest<ApiResponse<unknown>>(`/subscriptionPlans/update/${encodeURIComponent(String(id))}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export async function deleteSubscriptionPlan(id: string | number) {
  return apiRequest<ApiResponse<unknown>>(`/subscriptionPlans/delete/${encodeURIComponent(String(id))}`, {
    method: "DELETE",
  });
}

export async function fetchSingleTypeSubscriptionPlans() {
  return apiRequest<ApiResponse<SubscriptionPlan[]>>("/subscriptionPlans/type/single");
}

export async function fetchMultiTypeSubscriptionPlans() {
  return apiRequest<ApiResponse<SubscriptionPlan[]>>("/subscriptionPlans/type/multi");
}
