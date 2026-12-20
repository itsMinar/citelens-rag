import mongoose from "mongoose";

const chunkSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, index: true },
    documentId: { type: String, required: true, index: true },
    content: { type: String, required: true },
    embedding: { type: [Number], required: true },
    metadata: {
      filename: { type: String, required: true },
      chunkIndex: { type: Number, required: true },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

chunkSchema.index({ documentId: 1, "metadata.chunkIndex": 1 });

export const ChunkModel = mongoose.model("Chunk", chunkSchema);
