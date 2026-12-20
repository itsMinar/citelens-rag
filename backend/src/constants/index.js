export const DOCUMENT_STATUS = Object.freeze({
  PROCESSING: "processing",
  PROCESSED: "processed",
  FAILED: "failed",
});

/**
 * Maps accepted MIME types to canonical file extensions.
 */
export const SUPPORTED_MIME_TYPES = Object.freeze({
  "application/pdf": "pdf",
  "text/plain": "txt",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
});

export const SUPPORTED_EXTENSIONS = Object.freeze(["pdf", "txt", "docx"]);
