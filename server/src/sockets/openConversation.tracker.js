const { getSocketIdsByUserId } = require("./auth.socket");

// Phase 30/37 — open chat per socket (multi-device safe)
const openConversationsBySocket = new Map();

function setOpenConversation(socketId, conversationId) {
  if (!socketId || !conversationId) return;
  openConversationsBySocket.set(String(socketId), String(conversationId));
}

function clearOpenConversation(socketId) {
  openConversationsBySocket.delete(String(socketId));
}

function isConversationOpenForUser(userId, conversationId) {
  const socketIds = getSocketIdsByUserId(userId);
  const target = String(conversationId);

  return socketIds.some(
    (socketId) => openConversationsBySocket.get(socketId) === target
  );
}

module.exports = {
  openConversationsBySocket,
  setOpenConversation,
  clearOpenConversation,
  isConversationOpenForUser,
};
