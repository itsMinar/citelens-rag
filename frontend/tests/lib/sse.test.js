import { describe, expect, it } from "vitest";
import { createSseParser } from "../../src/lib/sse.js";

describe("createSseParser", () => {
  it("parses events delivered across arbitrary chunk boundaries", () => {
    const events = [];
    const parser = createSseParser((event) => events.push(event));

    parser.push('data: {"type":"sources","sources":[{"filename":"a.pdf"}]}\n\n');
    parser.push('data: {"type":"token","con');
    parser.push('tent":"Hello","done":false}\n\n');
    parser.push('data: {"type":"token","content":" world","done":false}\n\n');
    parser.push('data: {"type":"done","content":"","done":true}\n\n');

    expect(events).toEqual([
      { type: "sources", sources: [{ filename: "a.pdf" }] },
      { type: "token", content: "Hello", done: false },
      { type: "token", content: " world", done: false },
      { type: "done", content: "", done: true },
    ]);
  });

  it("supports CRLF separators and multi-line data fields", () => {
    const events = [];
    const parser = createSseParser((event) => events.push(event));

    parser.push('data: {"type":"token",\r\ndata: "content":"Hi","done":false}\r\n\r\n');
    parser.push(": keep-alive comment\r\n\r\n");
    parser.push('event: message\nid: 7\ndata: {"type":"done","content":"","done":true}\r\n\r\n');

    expect(events).toEqual([
      { type: "token", content: "Hi", done: false },
      { type: "done", content: "", done: true },
    ]);
  });

  it("flushes a final event that has no trailing blank line", () => {
    const events = [];
    const parser = createSseParser((event) => events.push(event));

    parser.push('data: {"type":"token","content":"tail","done":false}');
    expect(events).toEqual([]);

    parser.flush();
    expect(events).toEqual([{ type: "token", content: "tail", done: false }]);

    // A flushed parser never replays the same buffered data.
    parser.flush();
    expect(events).toHaveLength(1);
  });

  it("ignores malformed JSON payloads without throwing", () => {
    const events = [];
    const parser = createSseParser((event) => events.push(event));

    parser.push("data: not-json\n\n");
    parser.push('data: {"type":"token","content":"ok","done":false}\n\n');

    expect(events).toEqual([{ type: "token", content: "ok", done: false }]);
  });
});
