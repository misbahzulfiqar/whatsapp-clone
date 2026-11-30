import apiClient from "./client";

export function getMessages(conversationId, params = {}) {
  return apiClient.get(`/conversations/${conversationId}/messages`, {
    params,
  });
}

export function searchMessages(query) {
  return apiClient.get("/messages/search", {
    params: { q: query },
  });
}

export function getMessageHistory(me, withUser) {
  return apiClient.get("/messages/history", {
    params: { me, with: withUser },
  });
}