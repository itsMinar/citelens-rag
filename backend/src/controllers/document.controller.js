import * as documentService from "../services/document.service.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const uploadDocument = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw ApiError.badRequest("No file uploaded", "FILE_REQUIRED");
  }

  const result = await documentService.uploadAndProcessDocument({
    user: req.user,
    file: req.file,
  });

  res.status(201).json({
    message: "Document uploaded and processed successfully",
    document: result.document,
    chunkCount: result.chunkCount,
  });
});

export const listDocuments = asyncHandler(async (req, res) => {
  const documents = await documentService.listDocuments(req.user.id);
  res.json({ documents });
});

export const deleteDocument = asyncHandler(async (req, res) => {
  const document = await documentService.deleteDocument({
    userId: req.user.id,
    documentId: req.params.id,
  });

  res.json({
    message: "Document deleted successfully",
    document,
  });
});
