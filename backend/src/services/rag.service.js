import { config } from "../config/env.js";
import { getOpenAIClient } from "../config/openai.js";
import { mapOpenAIError } from "../utils/openaiErrors.js";
import { embedText } from "./embedding.service.js";
import { searchChunks } from "./vectorStore.service.js";

export const NO_CONTEXT_ANSWER =
  "I couldn't find any relevant information in your documents to answer this question.";

const SYSTEM_PROMPT = [
  "You are a helpful assistant that answers questions strictly based on the provided document context.",
  "Use only the information in the context. If the context is insufficient to answer, say so clearly instead of guessing.",
  "Cite the sources you use with inline markers like [1], [2] matching the numbered context blocks.",
  "Keep answers concise and accurate.",
].join(" ");

function buildContext(chunks) {
  return chunks
    .map((chunk, index) => {
      const filename = chunk.metadata?.filename ?? "document";
      const chunkIndex = chunk.metadata?.chunkIndex ?? index;
      return `[${index + 1}] (${filename}, chunk ${chunkIndex})\n${chunk.content}`;
    })
    .join("\n\n");
}

function buildMessages(chunks, query) {
  return [
    { role: "system", content: SYSTEM_PROMPT },
    {
      role: "user",
      content: `Context:\n${buildContext(chunks)}\n\nQuestion: ${query}\n\nAnswer:`,
    },
  ];
}

export function toSources(chunks) {
  return chunks.map((chunk) => ({
    content: chunk.content,
    score: chunk.score,
    documentId: chunk.documentId,
    filename: chunk.metadata?.filename,
    chunkIndex: chunk.metadata?.chunkIndex,
  }));
}

export async function retrieveContext(userId, query) {
  const queryEmbedding = await embedText(query);
  return searchChunks({
    userId,
    queryEmbedding,
    topK: config.retrieval.topK,
    minScore: config.retrieval.minScore,
  });
}

export async function answerQuery({ userId, query, signal }) {
  const chunks = await retrieveContext(userId, query);
  const sources = toSources(chunks);

  if (chunks.length === 0) {
    return { query, answer: NO_CONTEXT_ANSWER, sources };
  }

  const client = getOpenAIClient();
  try {
    const completion = await client.chat.completions.create(
      {
        model: config.openai.llmModel,
        temperature: config.openai.temperature,
        messages: buildMessages(chunks, query),
      },
      { signal },
    );

    const answer = completion.choices?.[0]?.message?.content?.trim() || NO_CONTEXT_ANSWER;
    return { query, answer, sources };
  } catch (error) {
    throw mapOpenAIError(error);
  }
}

/**
 * Streams answer tokens for already-retrieved chunks. Yields string deltas.
 */
export async function* streamCompletion({ query, chunks, signal }) {
  const client = getOpenAIClient();
  let stream;

  try {
    stream = await client.chat.completions.create(
      {
        model: config.openai.llmModel,
        temperature: config.openai.temperature,
        messages: buildMessages(chunks, query),
        stream: true,
      },
      { signal },
    );
  } catch (error) {
    throw mapOpenAIError(error);
  }

  try {
    for await (const part of stream) {
      const delta = part.choices?.[0]?.delta?.content;
      if (delta) yield delta;
    }
  } catch (error) {
    throw mapOpenAIError(error);
  }
}
