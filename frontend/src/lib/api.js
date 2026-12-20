import { config } from "../config/env.js";
import { createSseParser } from "./sse.js";

const TOKEN_KEY = "token";

export class ApiError extends Error {
  constructor(message, { status = 0, code = "API_ERROR", details, requestId } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }
}

export const tokenStorage = {
  get() {
    try {
      return window.localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token) {
    try {
      window.localStorage.setItem(TOKEN_KEY, token);
    } catch {
      return;
    }
  },
  clear() {
    try {
      window.localStorage.removeItem(TOKEN_KEY);
    } catch {
      return;
    }
  },
};

function buildUrl(path) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${config.apiBaseUrl}${normalizedPath}`;
}

function notifyUnauthorized() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("auth:unauthorized"));
  }
}

async function readBody(response) {
  if (response.status === 204) return null;

  const contentType = response.headers?.get?.("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }

  try {
    const text = await response.text();
    return text || null;
  } catch {
    return null;
  }
}

function extractErrorMessage(data, response) {
  if (data && typeof data === "object") {
    if (typeof data.error === "string") return data.error;
    if (typeof data.message === "string") return data.message;
    if (typeof data.detail === "string") return data.detail;
  }
  if (typeof data === "string" && data.trim()) return data.trim();
  return response.statusText || `Request failed with status ${response.status}`;
}

function toApiError(error, data, response) {
  return new ApiError(error, {
    status: response.status,
    code: data && typeof data === "object" ? data.code : undefined,
    details: data && typeof data === "object" ? data.details : undefined,
    requestId: data && typeof data === "object" ? data.requestId : undefined,
  });
}

export async function apiRequest(
  path,
  { method = "GET", body, token, headers = {}, signal, auth = true } = {},
) {
  const requestHeaders = { Accept: "application/json", ...headers };
  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  let requestBody;
  if (typeof FormData !== "undefined" && body instanceof FormData) {
    requestBody = body;
  } else if (body !== undefined) {
    requestHeaders["Content-Type"] = "application/json";
    requestBody = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(buildUrl(path), {
      method,
      headers: requestHeaders,
      body: requestBody,
      signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    throw new ApiError("Unable to reach the server. Check your connection and try again.", {
      code: "NETWORK_ERROR",
    });
  }

  const data = await readBody(response);

  if (!response.ok) {
    if (response.status === 401 && auth) {
      notifyUnauthorized();
    }
    throw toApiError(extractErrorMessage(data, response), data, response);
  }

  return data;
}

export async function streamQueryRequest(path, { token, body, signal, onEvent }) {
  const headers = {
    Accept: "text/event-stream",
    "Content-Type": "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(buildUrl(path), {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    throw new ApiError("Unable to reach the server. Check your connection and try again.", {
      code: "NETWORK_ERROR",
    });
  }

  if (!response.ok) {
    const data = await readBody(response);
    if (response.status === 401) {
      notifyUnauthorized();
    }
    throw toApiError(extractErrorMessage(data, response), data, response);
  }

  if (!response.body) {
    throw new ApiError("Streaming responses are not supported by this browser.", {
      code: "STREAM_UNSUPPORTED",
    });
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const parser = createSseParser(onEvent);

  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      parser.push(decoder.decode(value, { stream: true }));
    }
    parser.push(decoder.decode());
    parser.flush();
  } finally {
    try {
      reader.releaseLock?.();
    } catch {
      // Ignore stream cleanup errors.
    }
  }
}

export const api = {
  auth: {
    login: (credentials) =>
      apiRequest("/auth/login", { method: "POST", body: credentials, auth: false }),
    register: (credentials) =>
      apiRequest("/auth/register", { method: "POST", body: credentials, auth: false }),
    me: (token, signal) => apiRequest("/auth/me", { token, signal }),
  },
  documents: {
    list: (token, signal) => apiRequest("/documents", { token, signal }),
    upload: (token, file, signal) => {
      const formData = new FormData();
      formData.append("file", file);
      return apiRequest("/documents/upload", { method: "POST", body: formData, token, signal });
    },
    remove: (token, id) =>
      apiRequest(`/documents/${encodeURIComponent(id)}`, { method: "DELETE", token }),
  },
  queries: {
    ask: (token, query, signal) =>
      apiRequest("/queries", { method: "POST", body: { query }, token, signal }),
    stream: (token, query, { signal, onEvent }) =>
      streamQueryRequest("/queries/stream", { token, body: { query }, signal, onEvent }),
  },
};
