import path from "node:path";
import { config } from "../config/env.js";
import { logger } from "../config/logger.js";
import { DOCUMENT_STATUS, SUPPORTED_MIME_TYPES } from "../constants/index.js";
import { repositories } from "../repositories/index.js";
import { ApiError } from "../utils/ApiError.js";
import { chunkText } from "../utils/chunking.js";
import { embedTexts } from "./embedding.service.js";
import { extractText } from "./extraction.service.js";
import { deleteStoredFile, uploadDocumentFile } from "./storage.service.js";
import { addChunks, deleteDocumentChunks } from "./vectorStore.service.js";

export function serializeDocument(document) {
  return {
    id: String(document.id),
    filename: document.filename,
    fileType: document.fileType,
    size: document.size,
    status: document.status,
    chunkCount: document.chunkCount ?? 0,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  };
}

export async function uploadAndProcessDocument({ user, file }) {
  if (!file?.buffer) {
    throw ApiError.badRequest("No file uploaded", "FILE_REQUIRED");
  }

  const extension = path
    .extname(file.originalname ?? "")
    .toLowerCase()
    .replace(".", "");
  const fileType = SUPPORTED_MIME_TYPES[file.mimetype] ?? extension;
  if (!["pdf", "txt", "docx"].includes(fileType)) {
    throw ApiError.unsupportedMediaType(
      "Unsupported file type. Only PDF, TXT, and DOCX are allowed.",
      "UNSUPPORTED_FILE_TYPE",
    );
  }

  const text = await extractText({
    buffer: file.buffer,
    originalname: file.originalname,
  });
  const chunks = chunkText(text, {
    chunkSize: config.retrieval.chunkSize,
    overlap: config.retrieval.chunkOverlap,
  });

  if (chunks.length === 0) {
    throw ApiError.unprocessableEntity(
      "No readable text could be extracted from the document",
      "NO_TEXT_CONTENT",
    );
  }

  const document = await repositories.documents.create({
    userId: user.id,
    filename: path.basename(file.originalname),
    fileType,
    mimeType: file.mimetype,
    size: file.size,
    status: DOCUMENT_STATUS.PROCESSING,
    chunkCount: 0,
  });

  let storage = { provider: "none", publicId: null, url: null };

  try {
    const embeddings = await embedTexts(chunks.map((chunk) => chunk.content));
    storage = await uploadDocumentFile({
      buffer: file.buffer,
      mimetype: file.mimetype,
      userId: user.id,
    });

    const chunkDocuments = chunks.map((chunk, index) => ({
      userId: user.id,
      documentId: document.id,
      content: chunk.content,
      embedding: embeddings[index],
      metadata: {
        filename: document.filename,
        chunkIndex: chunk.index,
      },
    }));

    await addChunks(chunkDocuments);

    const processedDocument = await repositories.documents.updateById(document.id, {
      status: DOCUMENT_STATUS.PROCESSED,
      chunkCount: chunkDocuments.length,
      storage,
      error: null,
    });

    return {
      document: serializeDocument(processedDocument ?? document),
      chunkCount: chunkDocuments.length,
    };
  } catch (error) {
    await Promise.allSettled([
      deleteDocumentChunks(document.id),
      deleteStoredFile(storage),
      repositories.documents.updateById(document.id, {
        status: DOCUMENT_STATUS.FAILED,
        error: error instanceof ApiError ? error.message : "Document processing failed",
      }),
    ]);

    logger.error({ err: error, documentId: document.id }, "Document processing failed");
    throw error;
  }
}

export async function listDocuments(userId) {
  const documents = await repositories.documents.findByUser(userId);
  return documents.map(serializeDocument);
}

export async function deleteDocument({ userId, documentId }) {
  const document = await repositories.documents.findByIdForUser(documentId, userId);
  if (!document) {
    throw ApiError.notFound("Document not found", "DOCUMENT_NOT_FOUND");
  }

  await deleteDocumentChunks(document.id);
  await repositories.documents.deleteById(document.id);
  await deleteStoredFile(document.storage);

  return serializeDocument(document);
}
