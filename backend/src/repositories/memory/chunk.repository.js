import { randomUUID } from "node:crypto";
import { memoryStore } from "./store.js";

const clone = (chunk) => ({ ...chunk });

export const memoryChunkRepository = {
  async insertMany(chunks) {
    if (!chunks.length) return [];
    const now = new Date();
    const documents = chunks.map((chunk) => ({
      id: randomUUID(),
      ...chunk,
      createdAt: now,
      updatedAt: now,
    }));
    memoryStore.chunks.push(...documents);
    return documents.map(clone);
  },

  async findByUser(userId) {
    return memoryStore.chunks.filter((chunk) => chunk.userId === userId).map(clone);
  },

  async deleteByDocumentId(documentId) {
    const before = memoryStore.chunks.length;
    memoryStore.chunks = memoryStore.chunks.filter((chunk) => chunk.documentId !== documentId);
    return before - memoryStore.chunks.length;
  },
};
