const { setupMaster, setupWorker } = require("@socket.io/sticky");

/**
 * Phase 34 — Sticky Sessions
 *
 * Keeps one browser's Socket.IO session on the same worker.
 * Without this, long-polling requests can hit a different worker
 * and the handshake breaks.
 *
 * Primary: setupStickyMaster(httpServer) then listen on the port.
 * Worker:  setupStickyWorker(io) and do NOT call httpServer.listen().
 */

function setupStickyMaster(httpServer) {
  setupMaster(httpServer, {
    loadBalancingMethod: "least-connection",
  });
  console.log("Socket.IO sticky sessions master ready");
  return httpServer;
}

function setupStickyWorker(io) {
  setupWorker(io);
  console.log(
    `Socket.IO sticky worker attached (pid ${process.pid})`
  );
  return io;
}

module.exports = {
  setupStickyMaster,
  setupStickyWorker,
};
