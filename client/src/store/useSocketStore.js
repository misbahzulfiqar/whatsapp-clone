import { create } from "zustand";

export const useSocketStore = create((set) => ({
  connectionState: "idle",
  setConnectionState: (connectionState) => set({ connectionState }),
}));
