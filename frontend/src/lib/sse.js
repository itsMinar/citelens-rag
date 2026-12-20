/**
 * Incremental Server-Sent Events parser. Handles events split across network
 * chunks, CRLF or LF separators, multi-line data fields, and a final event
 * without a trailing blank line.
 */
export function createSseParser(onEvent) {
  let buffer = "";
  const separator = /\r?\n\r?\n/;

  const emitBlock = (block) => {
    const dataLines = [];
    for (const line of block.split(/\r?\n/)) {
      if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).replace(/^ /, ""));
      }
    }
    if (dataLines.length === 0) return;

    const payload = dataLines.join("\n");
    try {
      onEvent(JSON.parse(payload));
    } catch {
      return;
    }
  };

  return {
    push(chunk) {
      buffer += chunk;
      for (;;) {
        const match = buffer.match(separator);
        if (!match || match.index === undefined) break;
        const block = buffer.slice(0, match.index);
        buffer = buffer.slice(match.index + match[0].length);
        if (block.trim()) emitBlock(block);
      }
    },

    flush() {
      if (buffer.trim()) emitBlock(buffer);
      buffer = "";
    },
  };
}
