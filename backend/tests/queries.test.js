import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NO_CONTEXT_ANSWER } from "../src/services/rag.service.js";
import { app, auth, registerUser } from "./helpers.js";

const { mockClient } = vi.hoisted(() => ({
  mockClient: {
    embeddings: { create: vi.fn() },
    chat: { completions: { create: vi.fn() } },
  },
}));

vi.mock("../src/config/openai.js", () => ({
  getOpenAIClient: () => mockClient,
  resetOpenAIClient: vi.fn(),
}));

function parseSse(text) {
  return text
    .split("\n\n")
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => JSON.parse(block.replace(/^data:\s*/, "")));
}

async function uploadTextDocument(token, filename, content) {
  const response = await request(app)
    .post("/api/documents/upload")
    .set(auth(token))
    .attach("file", Buffer.from(content), { filename, contentType: "text/plain" });

  expect(response.status).toBe(201);
  return response.body.document;
}

beforeEach(() => {
  mockClient.embeddings.create.mockReset();
  mockClient.chat.completions.create.mockReset();
  mockClient.embeddings.create.mockImplementation(async ({ input }) => {
    const inputs = Array.isArray(input) ? input : [input];
    return {
      data: inputs.map((_text, index) => ({ index, embedding: [1, 0, 0] })),
    };
  });
});

describe("query validation", () => {
  it("requires authentication", async () => {
    const response = await request(app).post("/api/queries").send({ query: "Hello" });
    expect(response.status).toBe(401);
    expect(response.body.code).toBe("AUTH_REQUIRED");
  });

  it("validates the query body", async () => {
    const { token } = await registerUser();

    const empty = await request(app).post("/api/queries").set(auth(token)).send({ query: "  " });
    expect(empty.status).toBe(400);
    expect(empty.body.code).toBe("VALIDATION_ERROR");

    const tooLong = await request(app)
      .post("/api/queries")
      .set(auth(token))
      .send({ query: "a".repeat(2001) });
    expect(tooLong.status).toBe(400);
    expect(tooLong.body.code).toBe("VALIDATION_ERROR");
  });
});

describe("non-streaming queries", () => {
  it("answers from the user's retrieved document context", async () => {
    const { token } = await registerUser();
    const document = await uploadTextDocument(
      token,
      "france.txt",
      "The capital of France is Paris. It is home to the Eiffel Tower.",
    );

    mockClient.chat.completions.create.mockResolvedValueOnce({
      choices: [{ message: { content: "Paris is the capital of France [1]." } }],
    });

    const response = await request(app)
      .post("/api/queries")
      .set(auth(token))
      .send({ query: "What is the capital of France?" });

    expect(response.status).toBe(200);
    expect(response.body.answer).toBe("Paris is the capital of France [1].");
    expect(response.body.sources).toHaveLength(1);
    expect(response.body.sources[0]).toMatchObject({
      documentId: document.id,
      filename: "france.txt",
      score: expect.closeTo(1, 5),
    });

    const requestPayload = mockClient.chat.completions.create.mock.calls[0][0];
    expect(requestPayload.messages[1].content).toContain("Paris");
    expect(requestPayload.messages[1].content).toContain("What is the capital of France?");
  });

  it("does not call the LLM and returns a grounded fallback when no context exists", async () => {
    const { token } = await registerUser();

    const response = await request(app)
      .post("/api/queries")
      .set(auth(token))
      .send({ query: "What is the capital of France?" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      query: "What is the capital of France?",
      answer: NO_CONTEXT_ANSWER,
      sources: [],
    });
    expect(mockClient.chat.completions.create).not.toHaveBeenCalled();
  });

  it("does not retrieve chunks belonging to other users", async () => {
    const owner = await registerUser();
    const otherUser = await registerUser();
    await uploadTextDocument(owner.token, "france.txt", "The capital of France is Paris.");

    const response = await request(app)
      .post("/api/queries")
      .set(auth(otherUser.token))
      .send({ query: "What is the capital of France?" });

    expect(response.status).toBe(200);
    expect(response.body.answer).toBe(NO_CONTEXT_ANSWER);
    expect(response.body.sources).toEqual([]);
    expect(mockClient.chat.completions.create).not.toHaveBeenCalled();
  });

  it("maps provider failures to a safe 502 response", async () => {
    const { token } = await registerUser();
    await uploadTextDocument(token, "france.txt", "The capital of France is Paris.");

    mockClient.chat.completions.create.mockRejectedValueOnce(
      Object.assign(new Error("secret provider details"), { status: 500 }),
    );

    const response = await request(app)
      .post("/api/queries")
      .set(auth(token))
      .send({ query: "What is the capital of France?" });

    expect(response.status).toBe(502);
    expect(response.body.code).toBe("AI_PROVIDER_ERROR");
    expect(response.text).not.toContain("secret provider details");
  });
});

describe("streaming queries", () => {
  it("streams sources, tokens, and a completion event over SSE", async () => {
    const { token } = await registerUser();
    const document = await uploadTextDocument(
      token,
      "france.txt",
      "The capital of France is Paris. It is home to the Eiffel Tower.",
    );

    async function* generateStream() {
      yield { choices: [{ delta: { content: "Paris " } }] };
      yield { choices: [{ delta: { content: "is the capital [1]." } }] };
      yield { choices: [{ delta: {} }] };
    }

    mockClient.chat.completions.create.mockResolvedValueOnce(generateStream());

    const response = await request(app)
      .post("/api/queries/stream")
      .set(auth(token))
      .send({ query: "What is the capital of France?" });

    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toMatch(/text\/event-stream/);

    const events = parseSse(response.text);
    expect(events[0]).toMatchObject({
      type: "sources",
      sources: [expect.objectContaining({ documentId: document.id, filename: "france.txt" })],
    });

    const tokens = events
      .filter((event) => event.type === "token")
      .map((event) => event.content)
      .join("");
    expect(tokens).toBe("Paris is the capital [1].");
    expect(events.at(-1)).toMatchObject({ type: "done", done: true });

    const requestPayload = mockClient.chat.completions.create.mock.calls[0][0];
    expect(requestPayload.stream).toBe(true);
  });

  it("sends a fallback answer and done event when no context exists", async () => {
    const { token } = await registerUser();

    const response = await request(app)
      .post("/api/queries/stream")
      .set(auth(token))
      .send({ query: "What is the capital of France?" });

    expect(response.status).toBe(200);
    const events = parseSse(response.text);
    expect(events[0]).toMatchObject({ type: "sources", sources: [] });
    expect(events.find((event) => event.type === "token")).toMatchObject({
      type: "token",
      content: NO_CONTEXT_ANSWER,
      done: false,
    });
    expect(events.at(-1)).toMatchObject({ type: "done", done: true });
    expect(mockClient.chat.completions.create).not.toHaveBeenCalled();
  });

  it("emits an SSE error event when streaming fails after headers are sent", async () => {
    const { token } = await registerUser();
    await uploadTextDocument(token, "france.txt", "The capital of France is Paris.");

    async function* failingStream() {
      yield { choices: [{ delta: { content: "Partial " } }] };
      throw Object.assign(new Error("provider exploded"), { status: 500 });
    }

    mockClient.chat.completions.create.mockResolvedValueOnce(failingStream());

    const response = await request(app)
      .post("/api/queries/stream")
      .set(auth(token))
      .send({ query: "What is the capital of France?" });

    expect(response.status).toBe(200);
    const events = parseSse(response.text);
    expect(events.find((event) => event.type === "token").content).toBe("Partial ");
    expect(events.at(-1)).toMatchObject({
      type: "error",
      code: "AI_PROVIDER_ERROR",
      done: true,
    });
    expect(response.text).not.toContain("provider exploded");
  });
});
