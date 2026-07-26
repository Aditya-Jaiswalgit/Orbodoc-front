import React, { useEffect, useMemo, useState } from "react";
import { Bell, Calendar, CheckCircle, FileText, UserPlus, AlertCircle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { markAllNotificationsAsRead, markNotificationAsRead, fetchMyNotifications } from "@/features/admin/services/notificationApi";
import { getNotificationSocket, type SocketNotificationPayload } from "@/services/notifications/socket";

type NotificationIcon = "calendar" | "user" | "file" | "alert" | "check";

interface NotificationItem {
  id: number;
  title: string;
  message: string;
  time: string;
  unread: boolean;
  icon: NotificationIcon;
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

export default function NotificationDialog() {
  const { user, role, isAuthenticated } = useAuth();
  const currentUserId = user?.user_id ?? user?.userId ?? user?.id;
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const loadNotifications = async () => {
    setIsLoading(true);
    try {
      const payload = await fetchMyNotifications();
      const mapped: NotificationItem[] = (payload.data || []).map((item) => ({
        id: Number(item.not_rec_id),
        title: item.not_cat_name || "Notification",
        message: item.message || "",
        time: formatTime(item.created_at || item.sent_at),
        unread: !(item.is_read === 1 || item.is_read === true),
        icon: getIconByText(`${item.not_cat_name} ${item.message}`),
      }));
      setNotifications(mapped);
    } finally {
      setIsLoading(false);
    }
  };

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

    const join = () => {
      socket.emit("join_room", {
        userType,
        userId: currentUserId,
      });
    };

    if (socket.connected) {
      join();
    } else {
      socket.on("connect", join);
    }

    const onNotification = (data: SocketNotificationPayload) => {
      const item: NotificationItem = {
        id: Number(data.id),
        title: data.not_cat_name || data.title || "Notification",
        message: data.message || "",
        time: formatTime(data.created_at),
        unread: true,
        icon: getIconByText(data.message),
      };

      setNotifications((prev) => {
        const next = [item, ...prev.filter((n) => n.id !== item.id)];
        return next;
      });
    };

    socket.on("notification", onNotification);

    return () => {
      socket.off("notification", onNotification);
      socket.off("connect", join);
    };
  }, [isAuthenticated, currentUserId, role]);

  useEffect(() => {
    if (isOpen && isAuthenticated) {
      void loadNotifications();
    }
  }, [isOpen, isAuthenticated]);

  const unreadCount = useMemo(() => notifications.filter((n) => n.unread).length, [notifications]);

  const markAsRead = async (id: number) => {
    try {
      await markNotificationAsRead(id);
      try {
        const socket = getNotificationSocket();
        socket.emit("mark_as_read", { id });
      } catch (error) {
        console.error("Notification socket unavailable:", error);
      }
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, unread: false } : n)));
    } catch {
      // ignore local bell action errors
    }
  };

  const clearAll = async () => {
    try {
      await markAllNotificationsAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    } catch {
      // ignore local bell action errors
    }
  };

  const getIcon = (iconType: NotificationIcon) => {
    const props = { size: 18, className: "flex-shrink-0" };
    if (iconType === "calendar") return <Calendar {...props} className="text-blue-500" />;
    if (iconType === "user") return <UserPlus {...props} className="text-green-500" />;
    if (iconType === "file") return <FileText {...props} className="text-violet-500" />;
    if (iconType === "check") return <CheckCircle {...props} className="text-teal-500" />;
    return <AlertCircle {...props} className="text-amber-500" />;
  };

  return (
    <div className="relative">
      <button onClick={() => setIsOpen((prev) => !prev)} className="relative rounded-lg p-2 transition-colors hover:bg-gray-100" aria-label="Notifications">
        <Bell size={22} className="text-gray-700" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/20" onClick={() => setIsOpen(false)} />
          <div className="fixed left-1/2 top-20 z-50 flex max-h-[70vh] w-[calc(100vw-1rem)] max-w-[28rem] -translate-x-1/2 flex-col rounded-lg border border-gray-200 bg-white shadow-2xl sm:w-[calc(100vw-2rem)] md:absolute md:left-auto md:right-0 md:top-12 md:w-96 md:max-w-96 md:translate-x-0">
            <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 p-4">
              <div>
                <h3 className="text-lg font-semibold text-gray-800">Notifications</h3>
                <p className="text-sm text-gray-500">{unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}</p>
              </div>
              <button onClick={() => void clearAll()} className="text-sm font-medium text-teal-600 hover:text-teal-700">Mark all read</button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {isLoading && notifications.length === 0 ? (
                <div className="p-8 text-center text-sm text-gray-500">Loading notifications...</div>
              ) : notifications.length === 0 ? (
                <div className="p-8 text-center text-sm text-gray-500">No notifications</div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {notifications.map((notification) => (
                    <button key={notification.id} type="button" className={`w-full p-4 text-left transition-colors hover:bg-gray-50 ${notification.unread ? "bg-blue-50" : ""}`} onClick={() => void markAsRead(notification.id)}>
                      <div className="flex gap-3">
                        <div className="mt-1">{getIcon(notification.icon)}</div>
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-gray-800">{notification.title}</div>
                          <div className="mt-1 line-clamp-2 text-sm text-gray-600">{notification.message}</div>
                          <div className="mt-2 text-xs text-gray-500">{notification.time}</div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
