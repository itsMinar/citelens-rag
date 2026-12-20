/**
 * Splits text into overlapping chunks, preferring to break on whitespace so
 * words are not cut in half when possible.
 */
export function chunkText(text, { chunkSize = 500, overlap = 50 } = {}) {
  if (typeof text !== "string") return [];

  const normalized = text
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!normalized) return [];

  const safeChunkSize = Math.max(1, Math.floor(chunkSize));
  const safeOverlap = Math.max(0, Math.min(Math.floor(overlap), safeChunkSize - 1));
  const chunks = [];
  let start = 0;

  while (start < normalized.length) {
    let end = Math.min(start + safeChunkSize, normalized.length);

    if (end < normalized.length) {
      const lastWhitespace = normalized.lastIndexOf(" ", end);
      if (lastWhitespace > start + Math.floor(safeChunkSize * 0.6)) {
        end = lastWhitespace;
      }
    }

    const content = normalized.slice(start, end).trim();
    if (content) {
      chunks.push({ content, index: chunks.length });
    }

    if (end >= normalized.length) break;

    let nextStart = end - safeOverlap;
    if (nextStart <= start) {
      nextStart = start + 1;
    }
    start = nextStart;
  }

  return chunks;
}
