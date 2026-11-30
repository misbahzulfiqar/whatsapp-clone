import { io } from "socket.io-client";
import { getSocketOrigin } from "../api/origin";

const SOCKET_URL = getSocketOrigin();
const isLocal =
  SOCKET_URL.includes("localhost") || SOCKET_URL.includes("127.0.0.1");

export const socket = io(SOCKET_URL, {
  autoConnect: false,
  withCredentials: true,
  path: isLocal ? "/socket.io" : "/api/index/socket.io",
  transports: isLocal ? ["polling", "websocket"] : ["websocket"],
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 5000,
  timeout: 20000,
});

export function connectSocket() {
  if (!socket.connected) {
    socket.connect();
  }

  return socket;
}

export function disconnectSocket() {
  if (socket.connected) {
    socket.disconnect();
  }
}

export function restoreSocketSession(activeConversation) {
  if (!socket.connected || !activeConversation?.id) return;

  socket.emit("conversation_opened", {
    conversationId: activeConversation.id,
  });

  if (activeConversation.type === "group") {
    socket.emit("join_group", { roomId: activeConversation.id });
  }
}
