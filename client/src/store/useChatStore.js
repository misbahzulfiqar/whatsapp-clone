import { create } from "zustand";

export const useChatStore = create((set) => ({
  conversations: [],
  activeConversationId: null,
  messages: [],
  setConversations: (conversations) => set({ conversations }),
  setActiveConversationId: (activeConversationId) =>
    set({ activeConversationId }),
  setMessages: (messages) => set({ messages }),
}));
