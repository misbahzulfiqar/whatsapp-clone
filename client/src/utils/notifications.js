export function getNotificationPermission() {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

export async function requestNotificationPermission() {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }

  if (Notification.permission === "granted") return "granted";
  if (Notification.permission === "denied") return "denied";

  try {
    const result = await Notification.requestPermission();
    return result;
  } catch (error) {
    console.error("Notification permission failed:", error);
    return "denied";
  }
}

export function showBrowserNotification({ title, body, tag, onClick }) {
  if (typeof window === "undefined" || !("Notification" in window)) return null;
  if (Notification.permission !== "granted") return null;

  try {
    const notification = new Notification(title || "New message", {
      body: body || "",
      tag: tag || "whatsapp-clone-message",
      renotify: true,
    });

    notification.onclick = () => {
      window.focus();
      onClick?.();
      notification.close();
    };

    window.setTimeout(() => notification.close(), 6000);
    return notification;
  } catch (error) {
    console.error("Failed to show notification:", error);
    return null;
  }
}

export function previewTextFromMessage(message) {
  if (!message) return "New message";
  if (message.deletedForEveryone) return "This message was deleted";
  if (message.text) return String(message.text).slice(0, 120);
  if (message.attachment?.type === "image") return "📷 Photo";
  if (message.attachment?.type === "video") return "🎥 Video";
  if (message.attachment?.type === "voice") return "🎤 Voice message";
  if (message.attachment) return "📎 Attachment";
  return "New message";
}
