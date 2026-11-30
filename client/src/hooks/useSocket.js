import { useEffect } from "react";
import { connectSocket, disconnectSocket, socket } from "../socket/socket";
import { useAuthStore } from "../store/useAuthStore";
import { useSocketStore } from "../store/useSocketStore";

export function useSocket() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const setConnectionState = useSocketStore((state) => state.setConnectionState);

  useEffect(() => {
    if (!isAuthenticated) {
      disconnectSocket();
      setConnectionState("idle");
      return;
    }

    setConnectionState(socket.connected ? "connected" : "connecting");
    connectSocket();

    const handleConnect = () => {
      console.log("Connected to server:", socket.id);
      setConnectionState("connected");
    };

    const handleDisconnect = (reason) => {
      console.log("Disconnected from server:", reason);
      // Socket.IO will auto-retry; surface as reconnecting unless client forced close
      setConnectionState(
        reason === "io client disconnect" ? "idle" : "disconnected"
      );
    };

    const handleConnectError = (error) => {
      console.error("Socket auth error:", error.message);
      setConnectionState("error");
    };

    const handleReconnectAttempt = (attempt) => {
      console.log("Reconnect attempt:", attempt);
      setConnectionState("reconnecting");
    };

    const handleReconnect = (attempt) => {
      console.log("Reconnected after attempts:", attempt, "socket:", socket.id);
      setConnectionState("connected");
    };

    const handleReconnectError = (error) => {
      console.error("Reconnect error:", error.message);
      setConnectionState("error");
    };

    const handleReconnectFailed = () => {
      console.error("Reconnect failed");
      setConnectionState("failed");
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    socket.io.on("reconnect_attempt", handleReconnectAttempt);
    socket.io.on("reconnect", handleReconnect);
    socket.io.on("reconnect_error", handleReconnectError);
    socket.io.on("reconnect_failed", handleReconnectFailed);

    if (socket.connected) {
      setConnectionState("connected");
    }

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
      socket.io.off("reconnect_attempt", handleReconnectAttempt);
      socket.io.off("reconnect", handleReconnect);
      socket.io.off("reconnect_error", handleReconnectError);
      socket.io.off("reconnect_failed", handleReconnectFailed);
    };
  }, [isAuthenticated, setConnectionState]);

  return socket;
}
