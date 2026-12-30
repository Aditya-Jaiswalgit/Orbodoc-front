export interface NavigableNotification {
  entity_type?: string | null;
  entity_id?: string | number | null;
  not_cat_name?: string | null;
  title?: string | null;
  message?: string | null;
}

interface NotificationNavigationContext {
  role?: string | null;
  currentUserId?: string | number | null;
}

const withEntity = (path: string, key: string, entityId?: string | number | null) => {
  if (entityId === undefined || entityId === null || String(entityId).trim() === "") return path;
  const separator = path.includes("?") ? "&" : "?";
  return `${path}${separator}${key}=${encodeURIComponent(String(entityId))}`;
};

export function getNotificationDestination(
  notification: NavigableNotification,
  context: NotificationNavigationContext = {},
) {
  const entityType = String(notification.entity_type || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  const entityId = notification.entity_id;
  const role = String(context.role || "").trim().toLowerCase();
  const isOwnEntity = entityId != null && context.currentUserId != null && String(entityId) === String(context.currentUserId);

  if (["referral", "referrals"].includes(entityType)) return withEntity("/referrals", "referralId", entityId);
  if (["doctor_leave", "staff_leave", "leave", "leaves", "leave_request"].includes(entityType)) {
    return withEntity("/leaves-attendance?tab=leaves", "leaveId", entityId);
  }
  if (["appointment", "appointments"].includes(entityType)) return withEntity("/appointments", "appointmentId", entityId);
  if (["patient", "patients"].includes(entityType)) {
    return role === "patient" || isOwnEntity ? "/profile" : withEntity("/patients", "patientId", entityId);
  }
  if (["staff", "user", "staff_user"].includes(entityType)) {
    return isOwnEntity ? "/profile" : withEntity("/admin/user-role-management/create-user", "userId", entityId);
  }
  if (["treatment_bill", "treatment_billing"].includes(entityType)) return withEntity("/billing/treatment", "billId", entityId);
  if (["medicine_bill", "pharmacy_bill"].includes(entityType)) return withEntity("/billing/medicine", "billId", entityId);
  if (["lab_report", "lab_test", "lab_order"].includes(entityType)) return withEntity("/lab/reports", "reportId", entityId);
  if (["clinic", "clinics"].includes(entityType)) return withEntity("/clinics", "clinicId", entityId);
  if (["subscription", "subscription_plan", "plan"].includes(entityType)) return withEntity("/admin/subscription-plans", "planId", entityId);

  const text = `${notification.not_cat_name || ""} ${notification.title || ""} ${notification.message || ""}`.toLowerCase();
  if (
    text.includes("referral") ||
    text.includes("referred") ||
    text.includes("shared records") ||
    text.includes("shared their medical records") ||
    text.includes("shared your medical records") ||
    text.includes("self-shared")
  ) {
    return "/referrals";
  }
  if (
    text.includes("leave request") ||
    (text.includes("requested") && text.includes("leave")) ||
    (text.includes("leave (") && (text.includes("approved") || text.includes("rejected")))
  ) {
    return "/leaves-attendance?tab=leaves";
  }
  if (text.includes("appointment")) return "/appointments";
  if (text.includes("patient")) return role === "patient" ? "/profile" : "/patients";
  if (text.includes("profile") || text.includes("password")) return "/profile";
  if (text.includes("lab") || text.includes("report")) return "/lab/reports";
  if (text.includes("medicine") || text.includes("pharmacy")) return "/billing/medicine";
  if (text.includes("bill") || text.includes("payment")) return "/billing/treatment";
  if (text.includes("wallet") || text.includes("recharge")) return "/wallet";
  if (text.includes("video")) return role === "patient" ? "/patient/video-services/calls" : "/video-services/calls";
  if (text.includes("clinic")) return "/clinics";
  if (text.includes("user") || text.includes("role") || text.includes("staff")) return "/admin/user-role-management/create-user";
  return "/dashboard";
}
