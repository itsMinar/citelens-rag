import { config } from "../config/env.js";
import { getOpenAIClient } from "../config/openai.js";
import { ApiError } from "../utils/ApiError.js";
import { mapOpenAIError } from "../utils/openaiErrors.js";

const EMBEDDING_BATCH_SIZE = 64;

async function createEmbeddingsBatch(inputs) {
  const client = getOpenAIClient();

  try {
    const response = await client.embeddings.create({
      model: config.openai.embeddingModel,
      input: inputs,
    });

    return [...response.data].sort((a, b) => a.index - b.index).map((item) => item.embedding);
  } catch (error) {
    throw mapOpenAIError(error);
  }
}

/**
 * Embeds one or more texts with the configured embedding model, batching large
 * inputs to stay within provider limits.
 */
export async function embedTexts(texts) {
  if (!Array.isArray(texts) || texts.length === 0) return [];

  const embeddings = [];
  for (let start = 0; start < texts.length; start += EMBEDDING_BATCH_SIZE) {
    const batch = texts.slice(start, start + EMBEDDING_BATCH_SIZE);
    const batchEmbeddings = await createEmbeddingsBatch(batch);
    if (batchEmbeddings.length !== batch.length) {
      throw ApiError.badGateway(
        "The AI provider returned an incomplete embedding response",
        "AI_PROVIDER_ERROR",
      );
    }
    embeddings.push(...batchEmbeddings);
  }

  return embeddings;
}

export async function embedText(text) {
  const [embedding] = await embedTexts([text]);
  return embedding;
}
