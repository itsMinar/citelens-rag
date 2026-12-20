const rawApiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "").trim().replace(/\/+$/, "");

function resolveApiBaseUrl(value) {
  if (!value) return "/api";
  if (value.endsWith("/api")) return value;
  return `${value}/api`;
}

function readFlag(value, fallback) {
  if (value === undefined || value === null || value === "") return fallback;
  return value !== "false";
}

export const config = Object.freeze({
  apiBaseUrl: resolveApiBaseUrl(rawApiBaseUrl),
  appName: (import.meta.env.VITE_APP_NAME ?? "").trim() || "CiteLens",
  appDescription:
    (import.meta.env.VITE_APP_DESCRIPTION ?? "").trim() ||
    "Ask your documents. Get grounded answers you can verify.",
  enableStreaming: readFlag(import.meta.env.VITE_ENABLE_STREAMING, true),
  showSources: readFlag(import.meta.env.VITE_SHOW_SOURCES, true),
});
