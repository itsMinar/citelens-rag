import { randomUUID } from "node:crypto";
import { memoryStore } from "./store.js";

const clone = (document) => (document ? { ...document } : null);

export const memoryDocumentRepository = {
  async create(data) {
    const now = new Date();
    const document = {
      id: randomUUID(),
      storage: { provider: "none", publicId: null, url: null },
      error: null,
      ...data,
      createdAt: now,
      updatedAt: now,
    };
    memoryStore.documents.set(document.id, document);
    return clone(document);
  },

  async findByUser(userId) {
    return [...memoryStore.documents.values()]
      .filter((document) => document.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map(clone);
  },

  async findByIdForUser(id, userId) {
    const document = memoryStore.documents.get(id);
    if (!document || document.userId !== userId) return null;
    return clone(document);
  },

  async updateById(id, updates) {
    const document = memoryStore.documents.get(id);
    if (!document) return null;
    Object.assign(document, updates, { updatedAt: new Date() });
    return clone(document);
  },

  async deleteById(id) {
    return memoryStore.documents.delete(id);
  },
};
