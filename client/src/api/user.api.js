import apiClient from "./client";

export function getProfile() {
  return apiClient.get("/users/me");
}

export function updateProfile(payload) {
  return apiClient.patch("/users/me", payload);
}

export function searchUsers(query) {
  return apiClient.get("/users/search", {
    params: { q: query },
  });
}

export function getUserById(userId) {
  return apiClient.get(`/users/${userId}`);
}

export function getBlockedUsers() {
  return apiClient.get("/users/blocked");
}

export function blockUser(userId) {
  return apiClient.post(`/users/${userId}/block`);
}

export function unblockUser(userId) {
  return apiClient.delete(`/users/${userId}/block`);
}
