const http = require("http");
const { Server } = require("socket.io");
const { connectDatabase } = require("./config/database");
const { connectRedis } = require("./config/redis");

global.__waReady = (async () => {
  await connectDatabase();
  await connectRedis();
})().catch((error) => {
  console.error("Startup failed:", error);
  throw error;
});

const env = require("./config/env");
const app = require("./app");
const { initializeSockets } = require("./sockets");

const server = http.createServer(app);

const io = new Server(server, {
  path: "/api/index/socket.io",
  cors: {
    origin: env.clientUrl,
    credentials: true,
  },
});

initializeSockets(io);

module.exports = server;
