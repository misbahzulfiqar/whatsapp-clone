require("dotenv").config();

const requiredEnvVars = ["PORT", "CLIENT_URL", "MONGODB_URI", "JWT_SECRET"];

for (const key of requiredEnvVars) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 5000,
  clientUrl: process.env.CLIENT_URL,
  mongodbUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  redisUrl: process.env.REDIS_URL || "redis://127.0.0.1:6379",
  // Phase 32 — 0 = auto (up to 4 workers); set CLUSTER_WORKERS=2 etc. to override
  clusterWorkers: Number(process.env.CLUSTER_WORKERS) || 0,
};

module.exports = env;
