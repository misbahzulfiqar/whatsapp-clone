const env = require("./env");

let redisClient = null;

async function connectRedis() {
  // Redis will be wired in a later phase for presence and Socket.IO adapter.
  console.log(`Redis config ready (${env.redisUrl})`);
  return redisClient;
}

function getRedisClient() {
  return redisClient;
}

module.exports = {
  connectRedis,
  getRedisClient,
};
