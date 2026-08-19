import { apiRequest } from "@/services/api/client";

export interface NotificationInboxItem {
  not_rec_id: number;
  user_type?: string;
  user_id?: string | number;
  is_read: number | boolean;
  read_at?: string | null;
  not_id: number;
  title?: string;
  message: string;
  entity_type?: string | null;
  entity_id?: string | number | null;
  created_at?: string;
  sent_at?: string;
  not_cat_name?: string;
  category_description?: string;
  recipient_name?: string;
  role_id?: string | number | null;
  role_name?: string | null;
}

export interface NotificationInboxResponse {
  total: number;
  page: number;
  limit: number;
  data: NotificationInboxItem[];
}

export interface NotificationCategoryItem {
  not_cat_id: number;
  not_cat_name: string;
  description?: string;
}

export interface NotificationSubscriptionItem {
  not_sub_id?: number | null;
  user_type?: "staff" | "patient" | string | null;
  user_id?: number | string | null;
  user_name?: string | null;
  not_cat_id: number;
  clinic_id?: number | string | null;
  clinic_name?: string | null;
  not_id?: number | string | null;
  not_cat_name: string;
  description?: string;
  message?: string | null;
  notification_created_at?: string | null;
  is_subscribed: number | boolean;
}

export interface NotificationLogItem {
  not_log_id: number;
  not_id: number;
  role_id?: string | number | null;
  role_name?: string | null;
  user_type?: string;
  user_id?: string;
  channel?: string;
  status?: string;
  error_message?: string | null;
  retry_count?: number;
  sent_at?: string;
  message?: string;
}

export interface NotificationClinicOption {
  id: string;
  name: string;
}

export interface NotificationLogsResponse {
  total: number;
  page: number;
  limit: number;
  data: NotificationLogItem[];
}

export interface BroadcastPayload {
  clinic_id?: number;
  not_cat_id: number;
  title?: string;
  message: string;
  role_id?: number;
  target?: "all" | "staff" | "patients" | "patient";
  recipients?: Array<{ userType: "staff" | "patient"; userId: string | number }>;
}

export async function fetchMyNotifications(params?: { is_read?: 0 | 1 }) {
  const query =
    typeof params?.is_read === "number"
      ? `?is_read=${params.is_read}`
      : "";
  return apiRequest<NotificationInboxResponse>(`/notifications${query}`);
}

export async function fetchUnreadCount() {
  return apiRequest<{ count: number }>("/notifications/unread-count");
}

export async function markNotificationAsRead(receiverId: number) {
  return apiRequest<unknown>(`/notifications/${receiverId}/read`, {
    method: "PATCH",
  });
}

export async function markAllNotificationsAsRead() {
  return apiRequest<{ markedCount: number }>("/notifications/mark-all-read", {
    method: "PATCH",
  });
}

export async function clearMyNotifications() {
  return apiRequest<{ clearedCount: number }>("/notifications/clear", {
    method: "DELETE",
  });
}

export async function fetchNotificationSubscriptions(params?: { clinicId?: string | number }) {
  const clinicId = String(params?.clinicId ?? "").trim();
  const query = clinicId ? `?clinic_id=${encodeURIComponent(clinicId)}` : "";
  const payload = await apiRequest<{ subscriptions: NotificationSubscriptionItem[] }>(
    `/notifications/subscriptions${query}`,
  );
  return payload.subscriptions || [];
}

const normalizeClinicOptions = (payload: unknown): NotificationClinicOption[] => {
  const source = Array.isArray(payload)
    ? payload
    : Array.isArray((payload as { clinics?: unknown[] })?.clinics)
      ? (payload as { clinics: unknown[] }).clinics
      : Array.isArray((payload as { data?: unknown[] })?.data)
        ? (payload as { data: unknown[] }).data
        : [];

  return source
    .map((item) => {
      const clinic = item as {
        id?: string | number;
        clinic_id?: string | number;
        name?: string;
        clinic_name?: string;
      };
      const id = String(clinic.id ?? clinic.clinic_id ?? "").trim();
      const name = String(clinic.name ?? clinic.clinic_name ?? "Unnamed Clinic").trim();
      return { id, name };
    })
    .filter((clinic) => clinic.id);
};

export async function fetchMyClinicOptions() {
  const payload = await apiRequest<unknown>("/clinics/my-clinics");
  return normalizeClinicOptions(payload);
}

export async function updateNotificationSubscriptions(
  subscriptions: Array<{
    not_sub_id?: number | null;
    user_type?: string | null;
    user_id?: number | string | null;
    not_cat_id: number;
    clinic_id?: number | string | null;
    not_id?: number | string | null;
    is_subscribed: 0 | 1;
  }>,
) {
  return apiRequest<unknown>("/notifications/subscriptions", {
    method: "PUT",
    body: JSON.stringify({ subscriptions }),
  });
}

export async function fetchNotificationCategories() {
  const payload = await apiRequest<{ categories: NotificationCategoryItem[] }>(
    "/notifications/categories",
  );
  return payload.categories || [];
}

export async function broadcastNotification(payload: BroadcastPayload) {
  return apiRequest<unknown>("/notifications/broadcast", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchNotificationLogs() {
  return apiRequest<NotificationLogsResponse>("/notifications/logs");
}
