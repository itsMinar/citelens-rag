import mongoose from "mongoose";
import { DocumentModel } from "../../models/Document.js";

function toEntity(document) {
  if (!document) return null;
  return {
    id: String(document._id),
    userId: document.userId,
    filename: document.filename,
    fileType: document.fileType,
    mimeType: document.mimeType,
    size: document.size,
    status: document.status,
    chunkCount: document.chunkCount,
    storage: document.storage ?? { provider: "none", publicId: null, url: null },
    error: document.error ?? null,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  };
}

export const mongoDocumentRepository = {
  async create(data) {
    const document = await DocumentModel.create(data);
    return toEntity(document.toObject());
  },

  async findByUser(userId) {
    const documents = await DocumentModel.find({ userId }).sort({ createdAt: -1 }).lean();
    return documents.map(toEntity);
  },

  async findByIdForUser(id, userId) {
    if (!mongoose.isValidObjectId(id)) return null;
    const document = await DocumentModel.findOne({ _id: id, userId }).lean();
    return toEntity(document);
  },

  async updateById(id, updates) {
    if (!mongoose.isValidObjectId(id)) return null;
    const document = await DocumentModel.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, lean: true },
    );
    return toEntity(document);
  },

  async deleteById(id) {
    if (!mongoose.isValidObjectId(id)) return false;
    const result = await DocumentModel.deleteOne({ _id: id });
    return result.deletedCount > 0;
  },
};
