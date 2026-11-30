const {
  socketAuthMiddleware,
  registerAuthSocketHandlers,
} = require("./auth.socket");
const { registerMessageSocketHandlers } = require("./message.socket");
const {
  registerPresenceSocketHandlers,
  onlineUsers,
} = require("./presence.socket");
const { registerGroupSocketHandlers } = require("./group.socket");

function initializeSockets(io) {
  // block unauthenticated sockets
  io.use(socketAuthMiddleware);

  io.on("connection", (socket) => {
    console.log(
      "Socket connected:",
      socket.id,
      "user:",
      socket.data.user?.fullName
    );

    registerAuthSocketHandlers(socket);
    registerPresenceSocketHandlers(io, socket);
    registerMessageSocketHandlers(io, socket, onlineUsers);
    registerGroupSocketHandlers(io, socket);
  });
}

module.exports = {
  initializeSockets,
};