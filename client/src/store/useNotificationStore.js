import { create } from "zustand";

export const useNotificationStore = create((set) => ({
  permission: typeof Notification !== "undefined" ? Notification.permission : "unsupported",
  toast: null,
  setPermission: (permission) => set({ permission }),
  showToast: (toast) => set({ toast }),
  clearToast: () => set({ toast: null }),
}));
