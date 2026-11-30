const http = require("http");
const { Server } = require("socket.io");

const env = require("./config/env");
const { connectDatabase } = require("./config/database");
const { connectRedis } = require("./config/redis");
const app = require("./app");
const { initializeSockets } = require("./sockets");
const { attachClusterAdapter } = require("./sockets/cluster.adapter");
const { setupStickyWorker } = require("./sockets/sticky.session");

async function startServer(options = {}) {
  const clustered = Boolean(options.clustered);

  await connectDatabase();
  await connectRedis();

  const httpServer = http.createServer(app);

  const io = new Server(httpServer, {
    cors: {
      origin: env.clientUrl,
      credentials: true,
    },
  });

  if (clustered) {
    // Phase 33 — share emits across workers
    attachClusterAdapter(io);
    // Phase 34 — receive sticky-routed connections from primary (no listen)
    setupStickyWorker(io);
  }

  initializeSockets(io);

  if (clustered) {
    console.log(
      `Cluster worker ready (pid ${process.pid}) — waiting for sticky connections`
    );
    return;
  }

  // Single-process mode (npm run dev / npm start)
  httpServer.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
      console.error(
        `Port ${env.port} is already in use. Stop the other server process, then retry.`
      );
      console.error(
        "Tip (Windows): netstat -ano | findstr :5000  then  taskkill /PID <pid> /F"
      );
      process.exit(1);
      return;
    }
    throw error;
  });

  httpServer.listen(env.port, () => {
    console.log(
      `Server running on http://localhost:${env.port} (pid ${process.pid})`
    );
  });
}

// Allow cluster.js to import startServer without auto-listening twice
if (require.main === module) {
  startServer().catch((error) => {
    console.error("Failed to start server:", error);
    process.exit(1);
  });
}

module.exports = { startServer };
