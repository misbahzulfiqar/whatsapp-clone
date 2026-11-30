const jwt = require("jsonwebtoken");
const User = require("../models/User");
const env = require("../config/env");

// Phase 30 — userId -> Set of socketIds (multi tab/device)
const userSockets = new Map();

function getCookieValue(cookieHeader, name) {
  if (!cookieHeader) return null;

  const parts = cookieHeader.split(";").map((part) => part.trim());
  const found = parts.find((part) => part.startsWith(`${name}=`));

  if (!found) return null;
  return decodeURIComponent(found.split("=").slice(1).join("="));
}

async function socketAuthMiddleware(socket, next) {
  try {
    const token = getCookieValue(socket.handshake.headers.cookie, "token");

    if (!token) {
      return next(new Error("Authentication required"));
    }

    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.userId);

    if (!user || !user.isActive) {
      return next(new Error("Invalid authentication"));
    }

    socket.data.user = {
      id: String(user._id),
      fullName: user.fullName,
      email: user.email,
    };
    socket.data.authenticated = true;

    next();
  } catch (error) {
    next(new Error("Invalid or expired token"));
  }
}

function addUserSocket(userId, socketId) {
  const key = String(userId);
  if (!userSockets.has(key)) {
    userSockets.set(key, new Set());
  }
  userSockets.get(key).add(socketId);
}

function removeUserSocket(userId, socketId) {
  const key = String(userId);
  const sockets = userSockets.get(key);
  if (!sockets) return;

  sockets.delete(socketId);
  if (sockets.size === 0) {
    userSockets.delete(key);
  }
}

function getSocketIdsByUserId(userId) {
  const sockets = userSockets.get(String(userId));
  return sockets ? Array.from(sockets) : [];
}

// backward-compatible: first socket (or undefined)
function getSocketIdByUserId(userId) {
  const ids = getSocketIdsByUserId(userId);
  return ids[0];
}

function getUserIdBySocketId(socketId) {
  for (const [userId, sockets] of userSockets.entries()) {
    if (sockets.has(socketId)) return userId;
  }
  return null;
}

function emitToUser(io, userId, event, payload) {
  const socketIds = getSocketIdsByUserId(userId);
  socketIds.forEach((socketId) => {
    io.to(socketId).emit(event, payload);
  });
  return socketIds.length;
}

function emitToSocketIds(io, socketIds, event, payload) {
  (socketIds || []).forEach((socketId) => {
    if (socketId) io.to(socketId).emit(event, payload);
  });
}

function registerAuthSocketHandlers(socket) {
  const user = socket.data.user;

  if (!user) return;

  addUserSocket(user.id, socket.id);

  console.log(
    `User mapped: ${user.fullName} (${user.id}) -> ${socket.id} ` +
      `(devices: ${getSocketIdsByUserId(user.id).length})`
  );

  socket.on("disconnect", () => {
    removeUserSocket(user.id, socket.id);
    console.log(
      `User unmapped socket: ${user.fullName} (${user.id}) - ${socket.id} ` +
        `(devices left: ${getSocketIdsByUserId(user.id).length})`
    );
  });
}

module.exports = {
  socketAuthMiddleware,
  registerAuthSocketHandlers,
  userSockets,
  getSocketIdByUserId,
  getSocketIdsByUserId,
  getUserIdBySocketId,
  emitToUser,
  emitToSocketIds,
  addUserSocket,
  removeUserSocket,
};
