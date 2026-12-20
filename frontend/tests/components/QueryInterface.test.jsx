import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QueryInterface } from "../../src/components/query/QueryInterface.jsx";
import { AuthContext } from "../../src/context/authContext.js";
import { api } from "../../src/lib/api.js";

const authValue = {
  token: "test-token",
  user: { id: "u1", email: "ada@example.com" },
  initializing: false,
  isAuthenticated: true,
};

function renderQueryInterface() {
  return render(
    <AuthContext.Provider value={authValue}>
      <QueryInterface />
    </AuthContext.Provider>,
  );
}

const SOURCE = {
  content: "Retrieval-augmented generation combines search with language models.",
  score: 0.91,
  documentId: "doc-1",
  filename: "rag-notes.pdf",
  chunkIndex: 2,
};

describe("QueryInterface", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("streams an answer incrementally, shows sources, and cancels in-flight requests", async () => {
    const user = userEvent.setup();
    let receivedSignal;

    vi.spyOn(api.queries, "stream").mockImplementation(
      (_token, query, { signal, onEvent }) =>
        new Promise((_resolve, reject) => {
          receivedSignal = signal;
          expect(query).toBe("What is RAG?");
          onEvent({ type: "sources", sources: [SOURCE] });
          onEvent({ type: "token", content: "Retrieval", done: false });
          signal.addEventListener("abort", () => {
            const error = new Error("The operation was aborted");
            error.name = "AbortError";
            reject(error);
          });
        }),
    );

    renderQueryInterface();

    const input = screen.getByLabelText("Your question");
    await user.type(input, "What is RAG?");
    await user.click(screen.getByRole("button", { name: /ask question/i }));

    expect(await screen.findByText("Retrieval")).toBeInTheDocument();
    expect(screen.getByText("rag-notes.pdf")).toBeInTheDocument();
    expect(screen.getByText("91% match")).toBeInTheDocument();
    expect(screen.getByText("Chunk 2")).toBeInTheDocument();
    expect(screen.getByText("Generating live")).toBeInTheDocument();

    const cancelButton = screen.getByRole("button", { name: /^cancel$/i });
    await user.click(cancelButton);

    expect(receivedSignal.aborted).toBe(true);
    expect(
      await screen.findByText(/Generation stopped\. The partial answer above may be incomplete\./),
    ).toBeInTheDocument();
    expect(screen.getByText("Retrieval")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: /^cancel$/i })).not.toBeInTheDocument(),
    );
  });

  it("supports standard (non-streaming) mode", async () => {
    const user = userEvent.setup();
    const streamSpy = vi.spyOn(api.queries, "stream");
    const askSpy = vi.spyOn(api.queries, "ask").mockResolvedValue({
      query: "Summarize my notes",
      answer: "A complete, non-streamed answer.",
      sources: [],
    });

    renderQueryInterface();

    await user.click(screen.getByRole("button", { name: "Standard" }));
    await user.type(screen.getByLabelText("Your question"), "Summarize my notes");
    await user.click(screen.getByRole("button", { name: /ask question/i }));

    expect(await screen.findByText("A complete, non-streamed answer.")).toBeInTheDocument();
    expect(askSpy).toHaveBeenCalledWith(
      "test-token",
      "Summarize my notes",
      expect.any(AbortSignal),
    );
    expect(streamSpy).not.toHaveBeenCalled();
    expect(screen.getByText("Standard mode")).toBeInTheDocument();
  });

  it("shows an error with a retry action when the stream fails", async () => {
    const user = userEvent.setup();
    const streamSpy = vi
      .spyOn(api.queries, "stream")
      .mockImplementationOnce(async (_token, _query, { onEvent }) => {
        onEvent({
          type: "error",
          error: "OpenAI request failed",
          code: "OPENAI_ERROR",
          done: true,
        });
      })
      .mockImplementationOnce(async (_token, _query, { onEvent }) => {
        onEvent({ type: "token", content: "Recovered answer", done: false });
        onEvent({ type: "done", content: "", done: true });
      });

    renderQueryInterface();

    await user.type(screen.getByLabelText("Your question"), "Will this work?");
    await user.click(screen.getByRole("button", { name: /ask question/i }));

    expect(await screen.findByText("OpenAI request failed")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /try again/i }));

    expect(await screen.findByText("Recovered answer")).toBeInTheDocument();
    expect(streamSpy).toHaveBeenCalledTimes(2);
  });

  it("fills the question when a suggestion is clicked", async () => {
    const user = userEvent.setup();
    renderQueryInterface();

    await user.click(
      screen.getByRole("button", { name: "Summarize the key points in my documents" }),
    );
    expect(screen.getByLabelText("Your question")).toHaveValue(
      "Summarize the key points in my documents",
    );
  });
});
