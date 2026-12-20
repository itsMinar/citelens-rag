import { repositories } from "../repositories/index.js";
import { cosineSimilarity } from "../utils/cosineSimilarity.js";

export async function addChunks(chunks) {
  return repositories.chunks.insertMany(chunks);
}

/**
 * Retrieves the most similar chunks belonging to a specific user only, so
 * documents can never leak across accounts.
 */
export async function searchChunks({ userId, queryEmbedding, topK, minScore = 0 }) {
  const candidates = await repositories.chunks.findByUser(userId);
  if (candidates.length === 0) return [];

  return candidates
    .map((chunk) => ({
      ...chunk,
      score: cosineSimilarity(queryEmbedding, chunk.embedding),
    }))
    .filter((chunk) => chunk.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map(({ embedding: _embedding, ...chunk }) => chunk);
}

export async function deleteDocumentChunks(documentId) {
  return repositories.chunks.deleteByDocumentId(documentId);
}
