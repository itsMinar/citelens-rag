import { ChunkModel } from "../../models/Chunk.js";

function toEntity(document) {
  if (!document) return null;
  return {
    id: String(document._id),
    userId: document.userId,
    documentId: document.documentId,
    content: document.content,
    embedding: document.embedding,
    metadata: document.metadata,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  };
}

export const mongoChunkRepository = {
  async insertMany(chunks) {
    if (!chunks.length) return [];
    const documents = await ChunkModel.insertMany(chunks);
    return documents.map((document) => toEntity(document.toObject()));
  },

  async findByUser(userId) {
    const documents = await ChunkModel.find({ userId }).lean();
    return documents.map(toEntity);
  },

  async deleteByDocumentId(documentId) {
    const result = await ChunkModel.deleteMany({ documentId });
    return result.deletedCount ?? 0;
  },
};
