import { useEffect } from "react";
import { useNotificationStore } from "../../store/useNotificationStore";

function MessageToast() {
  const toast = useNotificationStore((state) => state.toast);
  const clearToast = useNotificationStore((state) => state.clearToast);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => clearToast(), 4500);
    return () => window.clearTimeout(timer);
  }, [toast, clearToast]);

  if (!toast) return null;

  return (
    <div className="wa-toast-stack" aria-live="polite">
      <div className="wa-message-toast" role="status">
        <strong>{toast.title}</strong>
        <p>{toast.body}</p>
        <button type="button" onClick={clearToast} aria-label="Dismiss">
          ✕
        </button>
      </div>
    </div>
  );
}

export default MessageToast;
