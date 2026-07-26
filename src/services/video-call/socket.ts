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

export function getVideoCallSocket() {
  if (socketRef) {
    return socketRef;
  }

  socketRef = io(getSocketUrl(), {
    transports: ["websocket", "polling"],
    withCredentials: true,
  });

  return socketRef;
}

export function disconnectVideoCallSocket() {
  if (socketRef) {
    socketRef.disconnect();
    socketRef = null;
  }
}
