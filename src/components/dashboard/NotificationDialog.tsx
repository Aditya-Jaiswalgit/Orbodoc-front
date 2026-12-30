import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatDistanceToNow } from "date-fns";
import {
  AlertCircle,
  ArrowRight,
  Bell,
  BellOff,
  Calendar,
  CalendarCheck2,
  Check,
  CheckCheck,
  CheckCircle,
  FileText,
  Loader2,
  Share2,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import {
  clearMyNotifications,
  fetchMyNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "@/features/admin/services/notificationApi";
import { getNotificationDestination } from "@/features/admin/services/notificationNavigation";
import {
  getNotificationSocket,
  type SocketNotificationPayload,
} from "@/services/notifications/socket";

type NotificationIcon = "referral" | "leave" | "calendar" | "user" | "file" | "alert" | "check";
type NotificationCategory = "all" | "referrals" | "leaves" | "appointments" | "labs" | "billing";

interface NotificationItem {
  id: number;
  title: string;
  message: string;
  createdAt?: string;
  time: string;
  unread: boolean;
  urgent: boolean;
  icon: NotificationIcon;
  category: Exclude<NotificationCategory, "all">;
  entityType?: string | null;
  entityId?: string | number | null;
}

const isReferralNotification = (entityType?: string | null, text?: string) => {
  const et = String(entityType || "").toLowerCase();
  const value = String(text || "").toLowerCase();
  return (
    et.includes("referral") ||
    value.includes("referral") ||
    value.includes("referred") ||
    value.includes("shared records") ||
    value.includes("shared their medical records") ||
    value.includes("shared your medical records") ||
    value.includes("self-shared")
  );
};

const isLeaveNotification = (entityType?: string | null, text?: string) => {
  const et = String(entityType || "").toLowerCase();
  const value = String(text || "").toLowerCase();
  return (
    et.includes("leave") ||
    value.includes("leave request") ||
    (value.includes("requested") && value.includes("leave")) ||
    (value.includes("leave (") && (value.includes("approved") || value.includes("rejected")))
  );
};

const getCategory = (entityType?: string | null, text?: string): Exclude<NotificationCategory, "all"> => {
  if (isReferralNotification(entityType, text)) {
    return "referrals";
  }
  if (isLeaveNotification(entityType, text)) {
    return "leaves";
  }
  const et = String(entityType || "").toLowerCase();
  const value = String(text || "").toLowerCase();
  if (et.includes("appointment") || value.includes("appointment")) return "appointments";
  if (et.includes("lab") || value.includes("lab") || value.includes("report")) return "labs";
  if (et.includes("bill") || value.includes("bill") || value.includes("payment") || value.includes("wallet")) {
    return "billing";
  }
  return "appointments";
};

const getIconByText = (entityType?: string | null, text?: string): NotificationIcon => {
  if (isReferralNotification(entityType, text)) {
    return "referral";
  }
  if (isLeaveNotification(entityType, text)) {
    return "leave";
  }
  const value = (text || "").toLowerCase();
  if (value.includes("appointment")) return "calendar";
  if (value.includes("patient") || value.includes("user")) return "user";
  if (value.includes("report") || value.includes("lab")) return "file";
  if (value.includes("success") || value.includes("paid") || value.includes("confirmed") || value.includes("booked")) {
    return "check";
  }
  return "alert";
};

const formatRelativeTime = (value?: string) => {
  if (!value) return "Just now";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Just now";
  return formatDistanceToNow(date, { addSuffix: true });
};

const NotificationTypeIcon = ({ type }: { type: NotificationIcon }) => {
  const className = "h-4 w-4";
  if (type === "referral") return <Share2 className={`${className} text-teal-600`} />;
  if (type === "leave") return <CalendarCheck2 className={`${className} text-amber-600`} />;
  if (type === "calendar") return <Calendar className={`${className} text-blue-600`} />;
  if (type === "user") return <UserPlus className={`${className} text-emerald-600`} />;
  if (type === "file") return <FileText className={`${className} text-violet-600`} />;
  if (type === "check") return <CheckCircle className={`${className} text-teal-600`} />;
  return <AlertCircle className={`${className} text-amber-600`} />;
};

const categoryPills: Array<{ id: NotificationCategory; label: string }> = [
  { id: "all", label: "All" },
  { id: "referrals", label: "Referrals" },
  { id: "leaves", label: "Leaves" },
  { id: "appointments", label: "Appointments" },
  { id: "labs", label: "Labs" },
  { id: "billing", label: "Billing" },
];

export default function NotificationDialog() {
  const { user, role, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const currentUserId = user?.user_id ?? user?.userId ?? user?.id;

  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<"read" | "clear" | null>(null);
  const [readTab, setReadTab] = useState<"unread" | "all">("unread");
  const [categoryFilter, setCategoryFilter] = useState<NotificationCategory>("all");
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [desktopPermission, setDesktopPermission] = useState<
    NotificationPermission | "unsupported"
  >(() =>
    typeof window !== "undefined" && "Notification" in window
      ? window.Notification.permission
      : "unsupported",
  );

  const showDesktopPopup = useCallback(
    (title: string, body: string, tag: string, onClick?: () => void) => {
      if (typeof window === "undefined" || !("Notification" in window)) return false;
      if (window.Notification.permission !== "granted") return false;
      try {
        const popup = new window.Notification(title, {
          body,
          icon: `${window.location.origin}/orbodoc.png`,
          tag,
        });
        popup.onclick = () => {
          window.focus();
          onClick?.();
          popup.close();
        };
        popup.onerror = (err) => {
          console.error("[DesktopNotification] error:", err);
        };
        return true;
      } catch (err) {
        console.error("[DesktopNotification] failed:", err);
        return false;
      }
    },
    [],
  );

  const requestDesktopAlerts = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      toast.error("Your browser does not support desktop notifications.");
      return;
    }
    try {
      const result = await window.Notification.requestPermission();
      setDesktopPermission(result);
      if (result === "granted") {
        toast.success("Desktop alerts enabled!");
        showDesktopPopup(
          "OrboDoc Alerts Enabled",
          "You will now receive desktop notifications for new updates.",
          `orbodoc-test-${Date.now()}`,
        );
      } else if (result === "denied") {
        toast.error("Desktop alerts are blocked. Please allow them in browser site settings.");
      }
    } catch {
      toast.error("Could not enable desktop alerts.");
    }
  };

  const sendTestDesktopAlert = () => {
    const shown = showDesktopPopup(
      "OrboDoc Test Alert",
      "If you see this popup, desktop notifications are working!",
      `orbodoc-test-${Date.now()}`,
    );
    if (shown) {
      toast.info("Test popup triggered. If not visible, check Windows Do Not Disturb / Chrome Notifications setting.");
    } else {
      toast.error("Desktop alerts are not permitted in this browser.");
    }
  };

  // Prevent toast spam for notifications already loaded or replayed on socket connect
  const knownIdsRef = useRef<Set<number>>(new Set());
  const initialLoadedRef = useRef(false);

  const mapItem = useCallback(
    (raw: {
      id: number;
      title?: string | null;
      not_cat_name?: string | null;
      message?: string | null;
      created_at?: string | null;
      sent_at?: string | null;
      is_read?: number | boolean;
      entity_type?: string | null;
      entity_id?: string | number | null;
    }): NotificationItem => {
      const rawTitle = raw.title || raw.not_cat_name || "Notification";
      const message = raw.message || "";
      const combined = `${rawTitle} ${raw.not_cat_name || ""} ${message}`;
      const isReferral = isReferralNotification(raw.entity_type, combined);
      const isLeave = isLeaveNotification(raw.entity_type, combined);
      const title =
        isReferral && rawTitle.trim().toLowerCase() === "appointment"
          ? "Patient Referral"
          : isLeave && rawTitle.trim().toLowerCase() === "user update"
            ? message.toLowerCase().includes("requested")
              ? "Leave Request"
              : "Leave Update"
            : rawTitle;
      const createdAt = raw.created_at || raw.sent_at || undefined;
      return {
        id: Number(raw.id),
        title,
        message,
        createdAt,
        time: formatRelativeTime(createdAt),
        unread: !(raw.is_read === 1 || raw.is_read === true),
        urgent: combined.toLowerCase().includes("urgent"),
        icon: getIconByText(raw.entity_type, combined),
        category: getCategory(raw.entity_type, combined),
        entityType: raw.entity_type,
        entityId: raw.entity_id,
      };
    },
    [],
  );

  const loadNotifications = useCallback(async () => {
    setIsLoading(true);
    try {
      const payload = await fetchMyNotifications();
      const mapped = Array.from(
        new Map(
          (payload.data || []).map((item) => {
            const notification = mapItem({
              id: Number(item.not_rec_id),
              title: item.title,
              not_cat_name: item.not_cat_name,
              message: item.message,
              created_at: item.created_at,
              sent_at: item.sent_at,
              is_read: item.is_read,
              entity_type: item.entity_type,
              entity_id: item.entity_id,
            });
            return [notification.id, notification] as const;
          }),
        ).values(),
      );
      mapped.forEach((n) => knownIdsRef.current.add(n.id));
      initialLoadedRef.current = true;
      setNotifications(mapped);
    } catch {
      // Keep silent on background load failures
    } finally {
      setIsLoading(false);
    }
  }, [mapItem]);

  // Load initial notifications on login so unread badge shows immediately
  useEffect(() => {
    if (!isAuthenticated || !currentUserId) return;
    void loadNotifications();
  }, [currentUserId, isAuthenticated, loadNotifications]);

  // Refresh when platter opens
  useEffect(() => {
    if (isOpen && isAuthenticated) void loadNotifications();
  }, [isAuthenticated, isOpen, loadNotifications]);

  // Real-time Socket.io listener + floating platter toast alert
  useEffect(() => {
    if (!isAuthenticated || !currentUserId) return;

    let socket: ReturnType<typeof getNotificationSocket> | null = null;
    try {
      socket = getNotificationSocket();
    } catch {
      return;
    }

    const userType = role === "patient" ? "patient" : "staff";
    const join = () => socket?.emit("join_room", { userType, userId: currentUserId });

    if (socket.connected) join();
    else socket.on("connect", join);

    const onNotification = (data: SocketNotificationPayload) => {
      const incoming = mapItem({
        id: Number(data.id),
        title: data.title,
        not_cat_name: data.not_cat_name,
        message: data.message,
        created_at: data.created_at,
        is_read: 0,
        entity_type: data.entity_type,
        entity_id: data.entity_id,
      });

      const isBrandNew = initialLoadedRef.current && !knownIdsRef.current.has(incoming.id);
      knownIdsRef.current.add(incoming.id);

      setNotifications((previous) => [
        incoming,
        ...previous.filter((notification) => notification.id !== incoming.id),
      ]);

      if (isBrandNew) {
        const destination = getNotificationDestination(
          {
            entity_type: incoming.entityType,
            entity_id: incoming.entityId,
            title: incoming.title,
            message: incoming.message,
          },
          { role, currentUserId },
        );
        toast(incoming.title, {
          description: incoming.message,
          duration: incoming.urgent ? 8000 : 5000,
          action: {
            label: "View",
            onClick: () => navigate(destination),
          },
        });

        // Show OS Desktop Notification whenever tab is hidden OR window is unfocused (side-by-side / other app)
        if (document.hidden || !document.hasFocus()) {
          showDesktopPopup(
            incoming.title,
            incoming.message,
            `orbodoc-${incoming.id}`,
            () => navigate(destination),
          );
        }
      }
    };

    socket.on("notification", onNotification);
    return () => {
      socket?.off("notification", onNotification);
      socket?.off("connect", join);
    };
  }, [currentUserId, isAuthenticated, mapItem, navigate, role, showDesktopPopup]);

  const unreadCount = useMemo(
    () => notifications.filter((notification) => notification.unread).length,
    [notifications],
  );

  const visibleNotifications = useMemo(
    () =>
      notifications.filter((n) => {
        if (readTab === "unread" && !n.unread) return false;
        if (categoryFilter !== "all" && n.category !== categoryFilter) return false;
        return true;
      }),
    [categoryFilter, notifications, readTab],
  );

  const markAsRead = async (id: number) => {
    const selected = notifications.find((notification) => notification.id === id);
    if (!selected?.unread) return;
    try {
      await markNotificationAsRead(id);
      try {
        getNotificationSocket().emit("mark_as_read", {
          id,
          userType: role === "patient" ? "patient" : "staff",
          userId: currentUserId,
        });
      } catch {
        // Ignore socket failure after API success
      }
      setNotifications((previous) =>
        previous.map((notification) =>
          notification.id === id ? { ...notification, unread: false } : notification,
        ),
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to mark notification as read");
    }
  };

  const markAllRead = async () => {
    try {
      setActionLoading("read");
      await markAllNotificationsAsRead();
      setNotifications((previous) => previous.map((n) => ({ ...n, unread: false })));
      toast.success("All notifications marked as read");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to mark notifications as read");
    } finally {
      setActionLoading(null);
    }
  };

  const openNotification = async (notification: NotificationItem) => {
    if (notification.unread) await markAsRead(notification.id);
    setIsOpen(false);
    navigate(
      getNotificationDestination(
        {
          entity_type: notification.entityType,
          entity_id: notification.entityId,
          title: notification.title,
          message: notification.message,
        },
        { role, currentUserId },
      ),
    );
  };

  const clearNotifications = async () => {
    try {
      setActionLoading("clear");
      await clearMyNotifications();
      knownIdsRef.current.clear();
      setNotifications([]);
      toast.success("Notification history cleared");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to clear notifications");
    } finally {
      setActionLoading(null);
    }
  };

  const viewAllNotifications = () => {
    setIsOpen(false);
    navigate("/admin/notifications?tab=history");
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((previous) => !previous)}
        className="relative grid h-10 w-10 place-items-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-teal-700"
        aria-label="Notifications"
        aria-expanded={isOpen}
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white shadow-sm ring-2 ring-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : null}
      </button>

      {isOpen ? (
        <>
          <div
            className="fixed inset-0 z-40 bg-slate-950/20 backdrop-blur-[1px]"
            onClick={() => setIsOpen(false)}
          />
          <section
            className="fixed inset-x-3 top-16 z-50 flex max-h-[calc(100dvh-5rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:left-auto sm:right-4 sm:w-[27rem] md:absolute md:right-0 md:top-12"
            aria-label="Notification platter"
          >
            {/* Header */}
            <header className="border-b border-slate-200 bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 px-4 py-3.5 text-white">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-white">Notifications</h3>
                    {unreadCount > 0 ? (
                      <span className="rounded-full border border-teal-300/30 bg-teal-400/20 px-2 py-0.5 text-[11px] font-semibold text-teal-200">
                        {unreadCount} new
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-300">
                    {unreadCount > 0 ? "Live updates across your clinic" : "You are all caught up"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {unreadCount > 0 ? (
                    <button
                      type="button"
                      onClick={() => void markAllRead()}
                      disabled={actionLoading !== null}
                      className="grid h-8 w-8 place-items-center rounded-lg text-slate-300 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
                      aria-label="Mark all notifications as read"
                      title="Mark all read"
                    >
                      {actionLoading === "read" ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCheck className="h-4 w-4" />
                      )}
                    </button>
                  ) : null}
                  {notifications.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => void clearNotifications()}
                      disabled={actionLoading !== null}
                      className="grid h-8 w-8 place-items-center rounded-lg text-slate-300 transition hover:bg-red-500/20 hover:text-red-200 disabled:opacity-50"
                      aria-label="Clear notification history"
                      title="Clear all"
                    >
                      {actionLoading === "clear" ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="grid h-8 w-8 place-items-center rounded-lg text-slate-300 transition hover:bg-white/10 hover:text-white"
                    aria-label="Close notifications"
                    title="Close"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Unread / All Toggle + Desktop Alerts Status */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-lg bg-white/10 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setReadTab("unread")}
                    className={`rounded-md px-3 py-1 font-medium transition ${
                      readTab === "unread" ? "bg-white text-slate-900 shadow-sm" : "text-slate-300 hover:text-white"
                    }`}
                  >
                    Unread ({unreadCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setReadTab("all")}
                    className={`rounded-md px-3 py-1 font-medium transition ${
                      readTab === "all" ? "bg-white text-slate-900 shadow-sm" : "text-slate-300 hover:text-white"
                    }`}
                  >
                    All ({notifications.length})
                  </button>
                </div>

                {desktopPermission === "default" ? (
                  <button
                    type="button"
                    onClick={() => void requestDesktopAlerts()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-teal-300/35 bg-teal-400/15 px-2.5 py-1 text-[11px] font-semibold text-teal-100 transition hover:bg-teal-400/25"
                  >
                    <Bell className="h-3 w-3" />
                    Enable Desktop Alerts
                  </button>
                ) : desktopPermission === "granted" ? (
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-200">
                      <Check className="h-3 w-3" />
                      Desktop Alerts On
                    </span>
                    <button
                      type="button"
                      onClick={sendTestDesktopAlert}
                      className="rounded-md border border-white/20 bg-white/10 px-2 py-0.5 text-[10px] font-medium text-white transition hover:bg-white/20"
                    >
                      Test
                    </button>
                  </div>
                ) : desktopPermission === "denied" ? (
                  <span className="text-[10px] text-amber-200/90">
                    Alerts blocked in browser
                  </span>
                ) : null}
              </div>
            </header>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-100 bg-slate-50/70 px-3 py-2">
              {categoryPills.map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setCategoryFilter(pill.id)}
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                    categoryFilter === pill.id
                      ? "border-teal-600 bg-teal-600 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:text-teal-700"
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>

            {/* List */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {isLoading && notifications.length === 0 ? (
                <div className="flex min-h-48 flex-col items-center justify-center p-8 text-sm text-slate-500">
                  <Loader2 className="mb-2 h-5 w-5 animate-spin text-teal-600" />
                  Loading notifications...
                </div>
              ) : visibleNotifications.length === 0 ? (
                <div className="flex min-h-48 flex-col items-center justify-center px-6 py-10 text-center">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-slate-100 text-slate-400">
                    <BellOff className="h-5 w-5" />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-slate-800">
                    {readTab === "unread" ? "No unread notifications" : "No notifications found"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {categoryFilter !== "all"
                      ? "Try switching to another category filter."
                      : "New alerts will pop up here in real time."}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {visibleNotifications.map((notification) => (
                    <div
                      key={notification.id}
                      onClick={() => void openNotification(notification)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          void openNotification(notification);
                        }
                      }}
                      className={`group relative cursor-pointer px-4 py-3 text-left transition-colors hover:bg-slate-50 ${
                        notification.urgent
                          ? "border-l-2 border-l-red-500 bg-red-50/40"
                          : notification.unread
                            ? "border-l-2 border-l-teal-500 bg-teal-50/40"
                            : "bg-white"
                      }`}
                    >
                      <div className="flex gap-3">
                        <div className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white shadow-sm">
                          <NotificationTypeIcon type={notification.icon} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {notification.title}
                            </p>
                            <div className="flex shrink-0 items-center gap-1">
                              {notification.unread ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void markAsRead(notification.id);
                                  }}
                                  title="Mark as read"
                                  aria-label="Mark as read"
                                  className="grid h-6 w-6 place-items-center rounded-md text-teal-600 opacity-70 transition hover:bg-teal-100 hover:opacity-100"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                              ) : null}
                            </div>
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-slate-600">
                            {notification.message}
                          </p>
                          <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-400">
                            <span>{notification.time}</span>
                            {notification.urgent ? (
                              <span className="rounded bg-red-100 px-1.5 py-0 text-[10px] font-semibold text-red-700">
                                URGENT
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <footer className="border-t border-slate-200 bg-slate-50/70 p-2">
              <button
                type="button"
                onClick={viewAllNotifications}
                className="flex h-9 w-full items-center justify-center gap-2 rounded-xl text-xs font-semibold text-teal-700 transition hover:bg-teal-50"
              >
                View all notifications <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </footer>
          </section>
        </>
      ) : null}
    </div>
  );
}
