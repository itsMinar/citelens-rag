import { config } from "../config/env.js";
import { createMemoryRepositories } from "./memory/index.js";
import { createMongoRepositories } from "./mongo/index.js";

/**
 * Storage is selected once at startup: MongoDB when DATABASE_URL is set,
 * otherwise a process-local in-memory implementation for dev/tests.
 */
export const repositories = config.db.url ? createMongoRepositories() : createMemoryRepositories();
