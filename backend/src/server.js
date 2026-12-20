import http from "node:http";
import { createApp } from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/db.js";
import { config } from "./config/env.js";
import { logger } from "./config/logger.js";

const server = http.createServer(createApp());
let isShuttingDown = false;

async function start() {
  try {
    await connectDatabase();

    if (config.jwt.usingDevelopmentSecret && !config.isTest) {
      logger.warn("JWT_SECRET is not set; using an insecure development secret");
    }

    server.listen(config.port, () => {
      logger.info(
        { port: config.port, env: config.env, storage: config.db.url ? "mongodb" : "memory" },
        `RAG backend listening on port ${config.port}`,
      );
    });
  } catch (error) {
    logger.fatal({ err: error }, "Failed to start server");
    process.exit(1);
  }
}

async function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  logger.info({ signal }, "Shutting down gracefully");

  const forceExitTimer = setTimeout(() => {
    logger.error("Graceful shutdown timed out; forcing exit");
    process.exit(1);
  }, config.shutdownTimeoutMs);
  forceExitTimer.unref();

  server.close(async (closeError) => {
    if (closeError) {
      logger.error({ err: closeError }, "Error while closing HTTP server");
    }

    try {
      await disconnectDatabase();
    } catch (error) {
      logger.error({ err: error }, "Error while disconnecting from database");
    }

    clearTimeout(forceExitTimer);
    logger.info("Shutdown complete");
    process.exit(closeError ? 1 : 0);
  });

  server.closeIdleConnections?.();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("unhandledRejection", (reason) => {
  logger.error({ err: reason }, "Unhandled promise rejection");
});

process.on("uncaughtException", (error) => {
  logger.fatal({ err: error }, "Uncaught exception");
  shutdown("uncaughtException");
});

start();
