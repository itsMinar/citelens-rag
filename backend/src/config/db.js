import mongoose from "mongoose";
import { config } from "./env.js";
import { logger } from "./logger.js";

const READY_STATES = ["disconnected", "connected", "connecting", "disconnecting"];

export async function connectDatabase() {
  if (!config.db.url) {
    logger.warn("DATABASE_URL is not set; using the in-memory repository (development only)");
    return false;
  }

  mongoose.set("strictQuery", true);
  await mongoose.connect(config.db.url, {
    maxPoolSize: config.db.maxPoolSize,
    serverSelectionTimeoutMS: 10000,
  });

  logger.info({ database: mongoose.connection.name }, "Connected to MongoDB");
  return true;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState === 0) return;
  await mongoose.disconnect();
}

export function getDatabaseHealth() {
  if (!config.db.url) {
    return { mode: "memory", configured: false, connected: true, state: "in-memory" };
  }

  const state = READY_STATES[mongoose.connection.readyState] ?? "unknown";
  return {
    mode: "mongodb",
    configured: true,
    connected: mongoose.connection.readyState === 1,
    state,
  };
}
