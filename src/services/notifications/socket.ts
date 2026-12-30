import { API_ROOT } from "@/config/api";
import { io, Socket } from "socket.io-client";

let socketRef: Socket | null = null;

function getSocketUrl() {
  const apiBase =
    import.meta.env.VITE_API_BASE_URL ||
    import.meta.env.VITE_API_URL ||
    `${API_ROOT}`;

  return String(apiBase).replace(/\/api\/?$/, "").replace(/\/$/, "");
}

export interface SocketNotificationPayload {
  id: number;
  not_id?: number;
  title?: string;
  not_cat_name?: string;
  message?: string;
  entity_type?: string | null;
  entity_id?: string | number | null;
  user_type?: "staff" | "patient";
  user_id?: string | number;
  created_at?: string;
}

export function getNotificationSocket() {
  if (socketRef) {
    return socketRef;
  }

  socketRef = io(getSocketUrl(), {
    transports: ["websocket", "polling"],
    withCredentials: true,
  });

  return socketRef;
}

export function disconnectNotificationSocket() {
  if (socketRef) {
    socketRef.disconnect();
    socketRef = null;
  }
}


