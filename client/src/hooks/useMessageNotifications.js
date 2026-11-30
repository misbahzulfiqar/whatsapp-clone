import { useEffect } from "react";
import { socket } from "../socket/socket";
import { useAuthStore } from "../store/useAuthStore";
import { useChatStore } from "../store/useChatStore";
import { useNotificationStore } from "../store/useNotificationStore";
import {
  getNotificationPermission,
  previewTextFromMessage,
  showBrowserNotification,
} from "../utils/notifications";

function isOwnMessage(message, currentUserId, socketId) {
  if (!message) return false;
  if (message.senderUserId && String(message.senderUserId) === String(currentUserId)) {
    return true;
  }
  if (message.senderId && message.senderId === socketId) return true;
  return false;
}

export function useMessageNotifications() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const currentUser = useAuthStore((state) => state.user);
  const activeConversationId = useChatStore((state) => state.activeConversationId);
  const setPermission = useNotificationStore((state) => state.setPermission);
  const showToast = useNotificationStore((state) => state.showToast);

  useEffect(() => {
    setPermission(getNotificationPermission());
  }, [setPermission]);

  useEffect(() => {
    if (!isAuthenticated) return;

    const notify = (message, kind) => {
      if (isOwnMessage(message, currentUser?.id, socket.id)) return;

      const conversationId = message.conversationId
        ? String(message.conversationId)
        : null;

      const viewingThisChat =
        conversationId &&
        activeConversationId &&
        String(activeConversationId) === conversationId;

      // If the user is actively looking at this chat in a focused tab, skip
      if (viewingThisChat && !document.hidden) return;

      const title =
        kind === "group"
          ? message.groupName || message.senderName || "Group message"
          : message.senderName || "New message";
      const body = previewTextFromMessage(message);

      showToast({
        id: `${message.messageId || Date.now()}`,
        title,
        body,
        conversationId,
      });

      if (document.hidden || !viewingThisChat) {
        showBrowserNotification({
          title,
          body,
          tag: conversationId || message.messageId || "message",
        });
      }

      if (document.hidden) {
        const previous = document.title;
        document.title = `(New) ${title}`;
        window.setTimeout(() => {
          if (document.title.startsWith("(New)")) {
            document.title = previous;
          }
        }, 4000);
      }
    };

    const handlePrivate = (message) => notify(message, "private");
    const handleGroup = (message) => notify(message, "group");

    socket.on("receive_message", handlePrivate);
    socket.on("receive_group_message", handleGroup);

    return () => {
      socket.off("receive_message", handlePrivate);
      socket.off("receive_group_message", handleGroup);
    };
  }, [
    isAuthenticated,
    currentUser?.id,
    activeConversationId,
    setPermission,
    showToast,
  ]);
}
