const {
  getSocketIdsByUserId,
  getUserIdBySocketId,
  emitToUser,
} = require("./auth.socket");

const onlineUsers = new Map(); // socketId -> presence data
const lastSeenUsers = new Map(); // userId -> lastSeenAt

function getOnlineUsers() {
  // Deduplicate by userId for a cleaner list, keep one socket per user
  // but still expose socketId for private targeting of a live tab.
  // For multi-device learning, return ALL sockets so each tab is visible.
  return Array.from(onlineUsers.values()).map((data) => ({
    socketId: data.socketId,
    userId: data.userId,
    fullName: data.fullName,
    status: "online",
    connectedAt: data.connectedAt,
    lastSeenAt: null,
  }));
}

function emitOnlineUsers(io) {
  io.emit("online_users", getOnlineUsers());
}

function isUserStillOnline(userId) {
  return getSocketIdsByUserId(userId).length > 0;
}

function registerPresenceSocketHandlers(io, socket) {
  const user = socket.data.user;

  onlineUsers.set(socket.id, {
    socketId: socket.id,
    userId: user.id,
    fullName: user.fullName,
    connectedAt: new Date().toISOString(),
  });

  lastSeenUsers.delete(user.id);

  io.emit("user_online", {
    socketId: socket.id,
    userId: user.id,
    fullName: user.fullName,
    status: "online",
  });

  emitOnlineUsers(io);

  socket.on("typing:start", ({ to }) => {
    if (!to) return;

    const payload = {
      from: socket.id,
      userId: user.id,
      fullName: user.fullName,
    };

    // Fan-out typing to all devices of the target user when possible
    const targetUserId = getUserIdBySocketId(to) || onlineUsers.get(to)?.userId;
    if (targetUserId) {
      emitToUser(io, targetUserId, "typing:start", payload);
    } else {
      io.to(to).emit("typing:start", payload);
    }
  });

  socket.on("typing:stop", ({ to }) => {
    if (!to) return;

    const payload = {
      from: socket.id,
      userId: user.id,
      fullName: user.fullName,
    };

    const targetUserId = getUserIdBySocketId(to) || onlineUsers.get(to)?.userId;
    if (targetUserId) {
      emitToUser(io, targetUserId, "typing:stop", payload);
    } else {
      io.to(to).emit("typing:stop", payload);
    }
  });

  socket.on("disconnect", () => {
    onlineUsers.delete(socket.id);

    // Only mark offline when user has no remaining devices/tabs
    if (!isUserStillOnline(user.id)) {
      const lastSeenAt = new Date().toISOString();
      lastSeenUsers.set(user.id, lastSeenAt);

      io.emit("user_offline", {
        socketId: socket.id,
        userId: user.id,
        fullName: user.fullName,
        status: "offline",
        lastSeenAt,
      });
    }

    emitOnlineUsers(io);
  });
}

function isUserOnline(socketId) {
  return onlineUsers.has(socketId);
}

module.exports = {
  registerPresenceSocketHandlers,
  isUserOnline,
  onlineUsers,
  lastSeenUsers,
};
