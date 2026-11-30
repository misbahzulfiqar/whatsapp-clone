const { createAdapter, setupPrimary } = require("@socket.io/cluster-adapter");

/**
 * Phase 33 — Socket.IO Cluster Adapter
 *
 * Without this, each worker has its own isolated Socket.IO memory.
 * Emits to rooms / socket ids on another worker never arrive.
 *
 * setupPrimary() must run in the Node cluster primary process.
 * createAdapter() must be attached to each worker's `io` instance.
 * Workers then relay events through the primary via IPC.
 */

function setupClusterAdapterPrimary() {
  setupPrimary();
  console.log("Socket.IO cluster adapter primary ready");
}

function attachClusterAdapter(io) {
  io.adapter(createAdapter());
  console.log(
    `Socket.IO cluster adapter attached (worker pid ${process.pid})`
  );
  return io;
}

module.exports = {
  setupClusterAdapterPrimary,
  attachClusterAdapter,
};
