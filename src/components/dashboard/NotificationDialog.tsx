import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Bell,
  BellOff,
  Calendar,
  CheckCheck,
  CheckCircle,
  FileText,
  Loader2,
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
import { useObjectPermission } from "@/features/permissions/useObjectPermission";
import { getNotificationDestination } from "@/features/admin/services/notificationNavigation";
import {
  getNotificationSocket,
  type SocketNotificationPayload,
} from "@/services/notifications/socket";

type NotificationIcon = "calendar" | "user" | "file" | "alert" | "check";

interface NotificationItem {
  id: number;
  title: string;
  message: string;
  time: string;
  unread: boolean;
  icon: NotificationIcon;
  entityType?: string | null;
  entityId?: string | number | null;
}

const getIconByText = (text?: string): NotificationIcon => {
  const value = (text || "").toLowerCase();
  if (value.includes("appointment")) return "calendar";
  if (value.includes("patient") || value.includes("user")) return "user";
  if (value.includes("report") || value.includes("lab")) return "file";
  if (value.includes("success") || value.includes("paid")) return "check";
  return "alert";
};

const formatTime = (value?: string) => {
  if (!value) return "Now";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Now";
  return date.toLocaleString();
};

const NotificationTypeIcon = ({ type }: { type: NotificationIcon }) => {
  const className = "h-4 w-4";
  if (type === "calendar") return <Calendar className={`${className} text-blue-600`} />;
  if (type === "user") return <UserPlus className={`${className} text-emerald-600`} />;
  if (type === "file") return <FileText className={`${className} text-violet-600`} />;
  if (type === "check") return <CheckCircle className={`${className} text-teal-600`} />;
  return <AlertCircle className={`${className} text-amber-600`} />;
};

export default function NotificationDialog() {
  const { user, role, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const notificationPermission = useObjectPermission("notifications");
  const currentUserId = user?.user_id ?? user?.userId ?? user?.id;
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<"read" | "clear" | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const loadNotifications = useCallback(async () => {
    setIsLoading(true);
    try {
      const payload = await fetchMyNotifications({ is_read: 0 });
      const mapped = Array.from(
        new Map(
          (payload.data || []).map((item) => {
            const notification: NotificationItem = {
              id: Number(item.not_rec_id),
              title: item.not_cat_name || "Notification",
              message: item.message || "",
              time: formatTime(item.created_at || item.sent_at),
              unread: !(item.is_read === 1 || item.is_read === true),
              icon: getIconByText(`${item.not_cat_name} ${item.message}`),
              entityType: item.entity_type,
              entityId: item.entity_id,
            };
            return [notification.id, notification] as const;
          }),
        ).values(),
      );
      setNotifications(mapped);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load notifications");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !currentUserId) return;

    let socket: ReturnType<typeof getNotificationSocket> | null = null;
    try {
      socket = getNotificationSocket();
    } catch (error) {
      console.error("Notification socket unavailable:", error);
      return;
    }
    const userType = role === "patient" ? "patient" : "staff";
    const join = () => socket.emit("join_room", { userType, userId: currentUserId });

    if (socket.connected) join();
    else socket.on("connect", join);

    const onNotification = (data: SocketNotificationPayload) => {
      const item: NotificationItem = {
        id: Number(data.id),
        title: data.not_cat_name || data.title || "Notification",
        message: data.message || "",
        time: formatTime(data.created_at),
        unread: true,
        icon: getIconByText(data.message),
        entityType: data.entity_type,
        entityId: data.entity_id,
      };
      setNotifications((previous) => [
        item,
        ...previous.filter((notification) => notification.id !== item.id),
      ]);
    };

    socket.on("notification", onNotification);
    return () => {
      socket.off("notification", onNotification);
      socket.off("connect", join);
    };
  }, [currentUserId, isAuthenticated, role]);

  useEffect(() => {
    if (isOpen && isAuthenticated) void loadNotifications();
  }, [isAuthenticated, isOpen, loadNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((notification) => notification.unread).length,
    [notifications],
  );

  const markAsRead = async (id: number) => {
    const selected = notifications.find((notification) => notification.id === id);
    if (!selected?.unread || !notificationPermission.canEdit) return;
    try {
      await markNotificationAsRead(id);
      try {
        getNotificationSocket().emit("mark_as_read", { id });
      } catch (error) {
        console.error("Notification socket unavailable:", error);
      }
      setNotifications((previous) =>
        previous.filter((notification) => notification.id !== id),
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to mark notification as read");
    }
  };

  const markAllRead = async () => {
    try {
      setActionLoading("read");
      await markAllNotificationsAsRead();
      setNotifications([]);
      toast.success("All notifications marked as read");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to mark notifications as read");
    } finally {
      setActionLoading(null);
    }
  };

  const openNotification = async (notification: NotificationItem) => {
    if (notification.unread && notificationPermission.canEdit) await markAsRead(notification.id);
    setIsOpen(false);
    navigate(getNotificationDestination(
      {
        entity_type: notification.entityType,
        entity_id: notification.entityId,
        title: notification.title,
        message: notification.message,
      },
      { role, currentUserId },
    ));
  };

  const clearNotifications = async () => {
    try {
      setActionLoading("clear");
      await clearMyNotifications();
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
        className="relative grid h-10 w-10 place-items-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-teal-700"
        aria-label="Notifications"
        aria-expanded={isOpen}
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-xs font-bold text-white">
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
            className="fixed inset-x-3 top-16 z-50 flex max-h-[calc(100dvh-5rem)] flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xl sm:left-auto sm:right-4 sm:w-[26rem] md:absolute md:right-0 md:top-12"
            aria-label="Recent notifications"
          >
            <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-4 py-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-950">Notifications</h3>
                  {unreadCount > 0 ? (
                    <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-700">
                      {unreadCount} new
                    </span>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {unreadCount > 0 ? "You have updates to review" : "You are all caught up"}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {notificationPermission.canEdit && unreadCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => void markAllRead()}
                    disabled={actionLoading !== null}
                    className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 transition hover:bg-teal-50 hover:text-teal-700 disabled:opacity-50"
                    aria-label="Mark all notifications as read"
                    title="Mark all read"
                  >
                    {actionLoading === "read" ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCheck className="h-4 w-4" />}
                  </button>
                ) : null}
                {notificationPermission.canDelete && notifications.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => void clearNotifications()}
                    disabled={actionLoading !== null}
                    className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                    aria-label="Clear notification history"
                    title="Clear notifications"
                  >
                    {actionLoading === "clear" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="grid h-9 w-9 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                  aria-label="Close notifications"
                  title="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {isLoading && notifications.length === 0 ? (
                <div className="flex min-h-48 flex-col items-center justify-center p-8 text-sm text-slate-500">
                  <Loader2 className="mb-2 h-5 w-5 animate-spin text-teal-600" />
                  Loading notifications...
                </div>
              ) : notifications.length === 0 ? (
                <div className="flex min-h-52 flex-col items-center justify-center px-6 py-10 text-center">
                  <span className="grid h-11 w-11 place-items-center rounded-lg bg-slate-100 text-slate-400">
                    <BellOff className="h-5 w-5" />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-slate-800">No notifications</p>
                  <p className="mt-1 text-xs text-slate-500">New updates will appear here.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {notifications.map((notification) => (
                    <button
                      key={notification.id}
                      type="button"
                      className={`relative w-full px-4 py-3.5 text-left transition-colors hover:bg-slate-50 ${notification.unread ? "bg-teal-50/60" : "bg-white"}`}
                      onClick={() => void openNotification(notification)}
                    >
                      <div className="flex gap-3">
                        <div className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white">
                          <NotificationTypeIcon type={notification.icon} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="truncate text-sm font-semibold text-slate-900">{notification.title}</p>
                            {notification.unread ? <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-teal-500" aria-label="Unread" /> : null}
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-sm leading-5 text-slate-600">{notification.message}</p>
                          <p className="mt-1.5 text-xs text-slate-400">{notification.time}</p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <footer className="border-t border-slate-200 bg-slate-50/70 p-2">
              <button
                type="button"
                onClick={viewAllNotifications}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-lg text-sm font-semibold text-teal-700 transition hover:bg-teal-50"
              >
                View all notifications <ArrowRight className="h-4 w-4" />
              </button>
            </footer>
          </section>
        </>
      ) : null}
    </div>
  );
}
