import apiClient from "./client";

export function listConversations() {
  return apiClient.get("/conversations");
}

export function createPrivateConversation(payload) {
  return apiClient.post("/conversations/private", payload);
}

export function createGroupConversation(payload) {
  return apiClient.post("/conversations/group", payload);
}

export function getConversation(conversationId) {
  return apiClient.get(`/conversations/${conversationId}`);
}

export function searchConversations(query) {
  return apiClient.get("/conversations/search", {
    params: { q: query },
  });
}

export function updateConversationSettings(conversationId, settings) {
  return apiClient.patch(`/conversations/${conversationId}`, settings);
}
