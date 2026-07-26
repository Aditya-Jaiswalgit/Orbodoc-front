import { apiRequest } from "@/services/api/client";
import type { ApiEnvelope, SaasSubscription } from "@/types/subscriptions";

export function toListResponse(payload: unknown): SaasSubscription[] {
  const body = payload as ApiEnvelope<SaasSubscription[]> | SaasSubscription[];
  if (Array.isArray(body)) return body;
  if (Array.isArray(body.result)) return body.result;
  if (Array.isArray(body.data)) return body.data;
  return [];
}

export function toSingleResponse(payload: unknown): SaasSubscription | null {
  const body = payload as ApiEnvelope<SaasSubscription> | SaasSubscription;
  if (!body || typeof body !== "object") return null;
  if ("result" in body && body.result && typeof body.result === "object") return body.result;
  if ("data" in body && body.data && typeof body.data === "object") return body.data;
  return body as SaasSubscription;
}

export const subscriptionService = {
  list: () => apiRequest<unknown>("/saasSubscriptions/"),
  add: (payload: Record<string, unknown>) =>
    apiRequest<SaasSubscription>("/saasSubscriptions/add", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getById: (id: string) => apiRequest<unknown>(`/saasSubscriptions/${encodeURIComponent(id)}`),
  update: (id: string, payload: Record<string, unknown>) =>
    apiRequest<unknown>(`/saasSubscriptions/update/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  remove: (id: string) =>
    apiRequest<unknown>(`/saasSubscriptions/delete/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  active: () => apiRequest<unknown>("/saasSubscriptions/status/active"),
  byClinic: (clinicId: string) =>
    apiRequest<unknown>(`/saasSubscriptions/clinic/${encodeURIComponent(clinicId)}`),
};
