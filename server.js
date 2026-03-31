const app = require("./src/app");
const { env } = require("./src/config/env");
const { connectPrisma, disconnectPrisma } = require("./src/config/db");

let server;

async function startServer() {
  try {
    await connectPrisma();

    server = app.listen(env.port, () => {
      console.log(`Server running on port ${env.port} in ${env.nodeEnv} mode`);
    });
  } catch (error) {
    console.error("Failed to start server", error);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`${signal} received. Shutting down server...`);

  if (server) {
    server.close(async () => {
      await disconnectPrisma();
      process.exit(0);
    });

    return;
  }

  await disconnectPrisma();
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("unhandledRejection", async (error) => {
  console.error("Unhandled promise rejection", error);
  await shutdown("unhandledRejection");
});

startServer();
