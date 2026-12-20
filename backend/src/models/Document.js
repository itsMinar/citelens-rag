import mongoose from "mongoose";
import { DOCUMENT_STATUS } from "../constants/index.js";

const documentSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    filename: { type: String, required: true, maxlength: 512 },
    fileType: { type: String, required: true, enum: ["pdf", "txt", "docx"] },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      required: true,
      enum: Object.values(DOCUMENT_STATUS),
      default: DOCUMENT_STATUS.PROCESSING,
    },
    chunkCount: { type: Number, default: 0, min: 0 },
    storage: {
      provider: { type: String, default: "none" },
      publicId: { type: String, default: null },
      url: { type: String, default: null },
    },
    error: { type: String, default: null },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

documentSchema.index({ userId: 1, createdAt: -1 });

export const DocumentModel = mongoose.model("Document", documentSchema);
