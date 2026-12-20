import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { config } from "../../src/config/env.js";
import { api, ApiError, apiRequest, streamQueryRequest, tokenStorage } from "../../src/lib/api.js";

function jsonResponse(body, { status = 200, statusText = "OK" } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText,
    headers: { get: (name) => (name.toLowerCase() === "content-type" ? "application/json" : null) },
    json: async () => body,
    text: async () => JSON.stringify(body),
  };
}

function streamResponse(chunks, { status = 200 } = {}) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 200 ? "OK" : "Error",
    headers: {
      get: (name) => (name.toLowerCase() === "content-type" ? "text/event-stream" : null),
    },
    body: stream,
  };
}

describe("api client", () => {
  beforeEach(() => {
    globalThis.fetch = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("builds URLs from the shared /api base and sends JSON credentials", async () => {
    globalThis.fetch.mockResolvedValueOnce(
      jsonResponse({ token: "jwt-token", user: { id: "u1", email: "ada@example.com" } }),
    );

    const data = await api.auth.login({ email: "ada@example.com", password: "password123" });

    expect(data.token).toBe("jwt-token");
    expect(config.apiBaseUrl.endsWith("/api")).toBe(true);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      `${config.apiBaseUrl}/auth/login`,
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ email: "ada@example.com", password: "password123" }),
      }),
    );
    const [, init] = globalThis.fetch.mock.calls[0];
    expect(init.headers["Content-Type"]).toBe("application/json");
    expect(init.headers.Authorization).toBeUndefined();
  });

  it("attaches the bearer token to authenticated requests", async () => {
    globalThis.fetch.mockResolvedValueOnce(jsonResponse({ documents: [] }));

    await api.documents.list("secret-token");

    const [url, init] = globalThis.fetch.mock.calls[0];
    expect(url).toBe(`${config.apiBaseUrl}/documents`);
    expect(init.headers.Authorization).toBe("Bearer secret-token");
  });

  it("uploads multipart form data with the 'file' field", async () => {
    globalThis.fetch.mockResolvedValueOnce(
      jsonResponse({
        message: "Document uploaded and processed successfully",
        document: { id: "d1", filename: "notes.pdf" },
        chunkCount: 3,
      }),
    );
    const file = new File(["hello"], "notes.pdf", { type: "application/pdf" });

    const data = await api.documents.upload("secret-token", file);

    expect(data.chunkCount).toBe(3);
    const [url, init] = globalThis.fetch.mock.calls[0];
    expect(url).toBe(`${config.apiBaseUrl}/documents/upload`);
    expect(init.method).toBe("POST");
    expect(init.body).toBeInstanceOf(FormData);
    expect(init.body.get("file")).toBe(file);
    expect(init.headers["Content-Type"]).toBeUndefined();
    expect(init.headers.Authorization).toBe("Bearer secret-token");
  });

  it("maps backend error responses to ApiError with code and requestId", async () => {
    globalThis.fetch.mockResolvedValueOnce(
      jsonResponse(
        {
          error: "Invalid email or password",
          code: "AUTH_INVALID_CREDENTIALS",
          requestId: "req-123",
          details: [{ path: "email", message: "bad" }],
        },
        { status: 401, statusText: "Unauthorized" },
      ),
    );

    const error = await api.auth.login({ email: "a@b.com", password: "wrong" }).catch((err) => err);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toBe("Invalid email or password");
    expect(error.status).toBe(401);
    expect(error.code).toBe("AUTH_INVALID_CREDENTIALS");
    expect(error.requestId).toBe("req-123");
    expect(error.details).toEqual([{ path: "email", message: "bad" }]);
  });

  it("notifies listeners when an authenticated request returns 401", async () => {
    globalThis.fetch.mockResolvedValueOnce(
      jsonResponse({ error: "Token expired", code: "TOKEN_EXPIRED" }, { status: 401 }),
    );
    const listener = vi.fn();
    window.addEventListener("auth:unauthorized", listener);

    await expect(api.documents.list("expired-token")).rejects.toMatchObject({
      status: 401,
      code: "TOKEN_EXPIRED",
    });
    expect(listener).toHaveBeenCalledTimes(1);

    window.removeEventListener("auth:unauthorized", listener);
  });

  it("does not treat login failures as an expired session", async () => {
    globalThis.fetch.mockResolvedValueOnce(
      jsonResponse(
        { error: "Invalid credentials", code: "AUTH_INVALID_CREDENTIALS" },
        { status: 401 },
      ),
    );
    const listener = vi.fn();
    window.addEventListener("auth:unauthorized", listener);

    await expect(api.auth.login({ email: "a@b.com", password: "nope" })).rejects.toBeInstanceOf(
      ApiError,
    );
    expect(listener).not.toHaveBeenCalled();

    window.removeEventListener("auth:unauthorized", listener);
  });

  it("wraps network failures in a friendly ApiError", async () => {
    globalThis.fetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));

    await expect(api.auth.me("token")).rejects.toMatchObject({
      name: "ApiError",
      code: "NETWORK_ERROR",
      message: "Unable to reach the server. Check your connection and try again.",
    });
  });

  it("rethrows abort errors untouched", async () => {
    const abortError = new Error("Aborted");
    abortError.name = "AbortError";
    globalThis.fetch.mockRejectedValueOnce(abortError);

    await expect(apiRequest("/auth/me", { token: "t" })).rejects.toBe(abortError);
  });

  it("streams SSE events from the query stream endpoint", async () => {
    globalThis.fetch.mockResolvedValueOnce(
      streamResponse([
        'data: {"type":"sources","sources":[{"filename":"a.pdf"}]}\n\n',
        'data: {"type":"token","content":"Hel',
        'lo","done":false}\n\ndata: {"type":"done","content":"","done":true}\n\n',
      ]),
    );
    const onEvent = vi.fn();

    await api.queries.stream("secret-token", "What is RAG?", { onEvent });

    const [url, init] = globalThis.fetch.mock.calls[0];
    expect(url).toBe(`${config.apiBaseUrl}/queries/stream`);
    expect(init.headers.Authorization).toBe("Bearer secret-token");
    expect(init.headers.Accept).toBe("text/event-stream");
    expect(JSON.parse(init.body)).toEqual({ query: "What is RAG?" });
    expect(onEvent.mock.calls.map(([event]) => event)).toEqual([
      { type: "sources", sources: [{ filename: "a.pdf" }] },
      { type: "token", content: "Hello", done: false },
      { type: "done", content: "", done: true },
    ]);
  });

  it("throws ApiError when the stream endpoint rejects the request", async () => {
    globalThis.fetch.mockResolvedValueOnce(
      jsonResponse({ error: "Too many requests", code: "RATE_LIMITED" }, { status: 429 }),
    );

    await expect(
      streamQueryRequest("/queries/stream", {
        token: "t",
        body: { query: "hi" },
        onEvent: vi.fn(),
      }),
    ).rejects.toMatchObject({ status: 429, code: "RATE_LIMITED", message: "Too many requests" });
  });

  it("stores, reads, and clears the auth token", () => {
    expect(tokenStorage.get()).toBeNull();
    tokenStorage.set("abc");
    expect(tokenStorage.get()).toBe("abc");
    tokenStorage.clear();
    expect(tokenStorage.get()).toBeNull();
  });
});
