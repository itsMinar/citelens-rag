import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "./helpers.js";

describe("health endpoints", () => {
  it("returns service health with a request id", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ status: "ok", service: "citelens-backend" });
    expect(response.headers["x-request-id"]).toBeTruthy();
    expect(response.headers["x-powered-by"]).toBeUndefined();
  });

  it("supports liveness and readiness probes", async () => {
    const live = await request(app).get("/api/health/live");
    expect(live.status).toBe(200);
    expect(live.body.status).toBe("ok");

    const ready = await request(app).get("/api/health/ready");
    expect(ready.status).toBe(200);
    expect(ready.body.status).toBe("ready");
    expect(ready.body.checks.database.mode).toBe("memory");
  });

  it("echoes a valid incoming x-request-id", async () => {
    const response = await request(app)
      .get("/api/health/live")
      .set("x-request-id", "test-request-id");

    expect(response.headers["x-request-id"]).toBe("test-request-id");
  });
});

describe("error handling", () => {
  it("returns structured JSON for unknown routes", async () => {
    const response = await request(app).get("/api/does-not-exist");

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({
      code: "ROUTE_NOT_FOUND",
      error: expect.stringContaining("not found"),
    });
    expect(response.body.requestId).toBeTruthy();
  });

  it("applies security headers", async () => {
    const response = await request(app).get("/api/health/live");

    expect(response.headers["x-content-type-options"]).toBe("nosniff");
    expect(response.headers["x-frame-options"]).toBeTruthy();
  });
});
