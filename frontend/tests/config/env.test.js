import { afterEach, describe, expect, it, vi } from "vitest";

async function loadConfig(env) {
  vi.resetModules();
  vi.unstubAllEnvs();
  for (const [key, value] of Object.entries(env)) {
    vi.stubEnv(key, value);
  }
  const { config } = await import("../../src/config/env.js");
  return config;
}

describe("config/env", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("falls back to the same-origin /api base and safe defaults", async () => {
    const config = await loadConfig({ VITE_API_BASE_URL: "" });

    expect(config.apiBaseUrl).toBe("/api");
    expect(config.appName).toBe("CiteLens");
    expect(config.enableStreaming).toBe(true);
    expect(config.showSources).toBe(true);
  });

  it("appends /api to a backend origin exactly once", async () => {
    const withOrigin = await loadConfig({ VITE_API_BASE_URL: "http://localhost:8000/" });
    expect(withOrigin.apiBaseUrl).toBe("http://localhost:8000/api");

    const alreadyPrefixed = await loadConfig({ VITE_API_BASE_URL: "https://rag.example.com/api" });
    expect(alreadyPrefixed.apiBaseUrl).toBe("https://rag.example.com/api");
  });

  it("honors custom app metadata and feature flags", async () => {
    const config = await loadConfig({
      VITE_APP_NAME: "My Docs",
      VITE_APP_DESCRIPTION: "Custom description",
      VITE_ENABLE_STREAMING: "false",
      VITE_SHOW_SOURCES: "false",
    });

    expect(config.appName).toBe("My Docs");
    expect(config.appDescription).toBe("Custom description");
    expect(config.enableStreaming).toBe(false);
    expect(config.showSources).toBe(false);
  });
});
