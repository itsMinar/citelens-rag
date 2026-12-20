import { getDatabaseHealth } from "../config/db.js";

export function health(_req, res) {
  res.json({
    status: "ok",
    service: "citelens-backend",
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
  });
}

export function liveness(_req, res) {
  res.json({ status: "ok" });
}

export function readiness(_req, res) {
  const database = getDatabaseHealth();
  const isReady = database.connected;

  res.status(isReady ? 200 : 503).json({
    status: isReady ? "ready" : "not_ready",
    checks: { database },
  });
}
