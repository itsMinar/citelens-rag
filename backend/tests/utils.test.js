import { describe, expect, it } from "vitest";
import { chunkText } from "../src/utils/chunking.js";
import { cosineSimilarity } from "../src/utils/cosineSimilarity.js";

describe("chunkText", () => {
  it("returns an empty list for blank text", () => {
    expect(chunkText("   \n\t ")).toEqual([]);
  });

  it("splits long text into overlapping chunks with sequential indexes", () => {
    const text = Array.from({ length: 120 }, (_value, index) => `word${index}`).join(" ");
    const chunks = chunkText(text, { chunkSize: 100, overlap: 20 });

    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.map((chunk) => chunk.index)).toEqual(chunks.map((_chunk, index) => index));
    for (const chunk of chunks) {
      expect(chunk.content.length).toBeLessThanOrEqual(100);
      expect(chunk.content.length).toBeGreaterThan(0);
    }
  });

  it("keeps short text in a single chunk", () => {
    const chunks = chunkText("Hello world", { chunkSize: 500, overlap: 50 });
    expect(chunks).toEqual([{ content: "Hello world", index: 0 }]);
  });
});

describe("cosineSimilarity", () => {
  it("computes similarity for valid vectors", () => {
    expect(cosineSimilarity([1, 0], [1, 0])).toBeCloseTo(1);
    expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0);
    expect(cosineSimilarity([1, 0], [-1, 0])).toBeCloseTo(-1);
  });

  it("returns 0 for invalid or zero vectors", () => {
    expect(cosineSimilarity([], [])).toBe(0);
    expect(cosineSimilarity([0, 0], [1, 1])).toBe(0);
    expect(cosineSimilarity([1], [1, 2])).toBe(0);
    expect(cosineSimilarity(null, [1])).toBe(0);
  });
});
