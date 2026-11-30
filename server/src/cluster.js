const cluster = require("cluster");
const http = require("http");
const os = require("os");
const env = require("./config/env");
const {
  setupClusterAdapterPrimary,
} = require("./sockets/cluster.adapter");
const { setupStickyMaster } = require("./sockets/sticky.session");

function resolveWorkerCount() {
  const cpuCount = os.cpus().length;
  const configured = env.clusterWorkers;

  if (configured > 0) {
    return Math.min(configured, cpuCount);
  }

  // Leave some headroom on the machine while learning clustering
  return Math.max(1, Math.min(cpuCount, 4));
}

function startPrimary() {
  const workerCount = resolveWorkerCount();

  // Needed so Buffer payloads (attachments/voice) survive IPC
  cluster.setupPrimary({
    serialization: "advanced",
  });

  // Phase 34 — primary owns the public port and sticky-routes clients
  const httpServer = http.createServer();
  setupStickyMaster(httpServer);

  // Phase 33 — primary side of the Socket.IO cluster adapter (IPC hub)
  setupClusterAdapterPrimary();

  console.log(`Primary process ${process.pid} is running`);
  console.log(
    `Spawning ${workerCount} worker(s) (logical CPUs: ${os.cpus().length})`
  );

  for (let i = 0; i < workerCount; i += 1) {
    cluster.fork();
  }

  cluster.on("online", (worker) => {
    console.log(`Worker ${worker.process.pid} is online`);
  });

  cluster.on("exit", (worker, code, signal) => {
    console.log(
      `Worker ${worker.process.pid} exited (code=${code}, signal=${signal}). Restarting…`
    );
    cluster.fork();
  });

  httpServer.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
      console.error(
        `Port ${env.port} is already in use. Stop the other server (npm run dev / npm start), then retry start:cluster.`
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
      `Sticky primary listening on http://localhost:${env.port}`
    );
  });
}

function startWorker() {
  const { startServer } = require("./server");

  startServer({ clustered: true }).catch((error) => {
    console.error(`Worker ${process.pid} failed to start:`, error);
    process.exit(1);
  });
}

if (cluster.isPrimary) {
  startPrimary();
} else {
  startWorker();
}
