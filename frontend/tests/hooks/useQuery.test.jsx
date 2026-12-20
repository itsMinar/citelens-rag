import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthContext } from "../../src/context/authContext.js";
import { useQuery } from "../../src/hooks/useQuery.js";
import { api } from "../../src/lib/api.js";

const authValue = {
  token: "test-token",
  user: { id: "u1", email: "ada@example.com" },
  initializing: false,
  isAuthenticated: true,
};

function wrapper({ children }) {
  return <AuthContext.Provider value={authValue}>{children}</AuthContext.Provider>;
}

function createControlledStream() {
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  return { gate, release };
}

describe("useQuery", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders streamed tokens incrementally and finishes on the done event", async () => {
    const { gate, release } = createControlledStream();
    vi.spyOn(api.queries, "stream").mockImplementation(async (token, query, { onEvent }) => {
      expect(token).toBe("test-token");
      expect(query).toBe("What is RAG?");
      onEvent({ type: "sources", sources: [{ filename: "notes.pdf", score: 0.9 }] });
      onEvent({ type: "token", content: "Retrieval", done: false });
      await gate;
      onEvent({ type: "token", content: " augmented generation", done: false });
      onEvent({ type: "done", content: "", done: true });
    });

    const { result } = renderHook(() => useQuery(), { wrapper });

    let pending;
    act(() => {
      pending = result.current.ask("  What is RAG?  ", "stream");
    });

    await waitFor(() => expect(result.current.answer).toBe("Retrieval"));
    expect(result.current.status).toBe("loading");
    expect(result.current.isLoading).toBe(true);
    expect(result.current.sources).toHaveLength(1);
    expect(result.current.query).toBe("What is RAG?");

    await act(async () => {
      release();
      await pending;
    });

    expect(result.current.answer).toBe("Retrieval augmented generation");
    expect(result.current.status).toBe("done");
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it("handles non-streaming responses", async () => {
    const askSpy = vi.spyOn(api.queries, "ask").mockResolvedValue({
      query: "Summarize",
      answer: "A concise summary.",
      sources: [{ filename: "report.docx", score: 0.8, content: "..." }],
    });

    const { result } = renderHook(() => useQuery(), { wrapper });

    await act(async () => {
      await result.current.ask("Summarize", "standard");
    });

    expect(askSpy).toHaveBeenCalledWith("test-token", "Summarize", expect.any(AbortSignal));
    expect(result.current.status).toBe("done");
    expect(result.current.mode).toBe("standard");
    expect(result.current.answer).toBe("A concise summary.");
    expect(result.current.sources).toHaveLength(1);
  });

  it("surfaces stream error events and keeps the error status", async () => {
    vi.spyOn(api.queries, "stream").mockImplementation(async (_token, _query, { onEvent }) => {
      onEvent({ type: "token", content: "Partial", done: false });
      onEvent({ type: "error", error: "OpenAI request failed", code: "OPENAI_ERROR", done: true });
    });

    const { result } = renderHook(() => useQuery(), { wrapper });

    await act(async () => {
      await result.current.ask("Question", "stream");
    });

    expect(result.current.status).toBe("error");
    expect(result.current.error).toBe("OpenAI request failed");
    expect(result.current.answer).toBe("Partial");
  });

  it("cancels an in-progress stream and keeps partial output", async () => {
    let capturedSignal;
    vi.spyOn(api.queries, "stream").mockImplementation(
      (_token, _query, { signal, onEvent }) =>
        new Promise((_resolve, reject) => {
          capturedSignal = signal;
          onEvent({ type: "token", content: "Partial answer", done: false });
          signal.addEventListener("abort", () => {
            const error = new Error("The operation was aborted");
            error.name = "AbortError";
            reject(error);
          });
        }),
    );

    const { result } = renderHook(() => useQuery(), { wrapper });

    let pending;
    act(() => {
      pending = result.current.ask("Long question", "stream");
    });

    await waitFor(() => expect(result.current.answer).toBe("Partial answer"));

    await act(async () => {
      result.current.cancel();
      await pending;
    });

    expect(capturedSignal.aborted).toBe(true);
    expect(result.current.status).toBe("cancelled");
    expect(result.current.answer).toBe("Partial answer");
    expect(result.current.error).toBeNull();
  });

  it("reports transport errors from non-streaming queries", async () => {
    vi.spyOn(api.queries, "ask").mockRejectedValue(new Error("Unable to reach the server."));

    const { result } = renderHook(() => useQuery(), { wrapper });

    await act(async () => {
      await result.current.ask("Question", "standard");
    });

    expect(result.current.status).toBe("error");
    expect(result.current.error).toBe("Unable to reach the server.");
  });

  it("ignores blank questions", async () => {
    const streamSpy = vi.spyOn(api.queries, "stream");
    const { result } = renderHook(() => useQuery(), { wrapper });

    await act(async () => {
      await result.current.ask("   ", "stream");
    });

    expect(streamSpy).not.toHaveBeenCalled();
    expect(result.current.status).toBe("idle");
  });
});
