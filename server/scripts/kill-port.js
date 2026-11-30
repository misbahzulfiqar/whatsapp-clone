/**
 * Kill whatever is LISTENING on a TCP port (Windows-friendly).
 * Usage: node scripts/kill-port.js 5000
 *
 * Important: npm run start and npm run start:cluster both use PORT from .env.
 * Run ONLY ONE of them — never both at the same time.
 */
const { execSync } = require("child_process");

const port = process.argv[2] || "5000";

function getListeningPids(portNumber) {
  try {
    const output = execSync(`netstat -ano | findstr :${portNumber}`, {
      encoding: "utf8",
    });

    const pids = new Set();
    for (const line of output.split(/\r?\n/)) {
      if (!/LISTENING/i.test(line)) continue;
      const parts = line.trim().split(/\s+/);
      const pid = parts[parts.length - 1];
      if (pid && /^\d+$/.test(pid) && pid !== "0") {
        pids.add(pid);
      }
    }
    return [...pids];
  } catch (error) {
    return [];
  }
}

const pids = getListeningPids(port);

if (pids.length === 0) {
  console.log(`Nothing is listening on port ${port}.`);
  process.exit(0);
}

for (const pid of pids) {
  try {
    execSync(`taskkill /PID ${pid} /F`, { stdio: "inherit" });
    console.log(`Killed PID ${pid} on port ${port}`);
  } catch (error) {
    console.error(`Failed to kill PID ${pid}:`, error.message);
  }
}
