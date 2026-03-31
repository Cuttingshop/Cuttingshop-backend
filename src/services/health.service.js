const { env } = require("../config/env");

function getApiHealth() {
  return {
    status: "ok",
    service: "backend",
    environment: env.nodeEnv,
    port: env.port,
    databaseConfigured: Boolean(env.databaseUrl),
    timestamp: new Date().toISOString(),
    uptimeInSeconds: Math.floor(process.uptime()),
  };
}

module.exports = {
  getApiHealth,
};
