import apiClient from "./client";

export function getGroupDetails(groupId) {
  return apiClient.get(`/conversations/${groupId}`);
}

export function addGroupMember(groupId, userId) {
  return apiClient.post(`/conversations/${groupId}/members`, { userId });
}

export function removeGroupMember(groupId, userId) {
  return apiClient.delete(`/conversations/${groupId}/members/${userId}`);
}

export function promoteGroupAdmin(groupId, userId) {
  return apiClient.patch(`/conversations/${groupId}/admins/promote`, {
    userId,
  });
}

export function demoteGroupAdmin(groupId, userId) {
  return apiClient.patch(`/conversations/${groupId}/admins/demote`, {
    userId,
  });
}