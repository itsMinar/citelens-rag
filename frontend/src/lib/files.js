export const MAX_FILE_SIZE = 10 * 1024 * 1024;

export const ACCEPTED_EXTENSIONS = ["pdf", "txt", "docx"];

export const ACCEPTED_FILE_TYPES =
  ".pdf,.txt,.docx,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export function getFileExtension(filename) {
  const parts = String(filename ?? "")
    .toLowerCase()
    .split(".");
  return parts.length > 1 ? parts.pop() : "";
}

/**
 * Mirrors the backend upload constraints so users get instant feedback.
 * Returns an error message, or null when the file is acceptable.
 */
export function validateDocumentFile(file) {
  if (!file) return "Choose a file to upload.";

  const extension = getFileExtension(file.name);
  if (!ACCEPTED_EXTENSIONS.includes(extension)) {
    return "Unsupported file type. Please upload a PDF, TXT, or DOCX file.";
  }
  if (file.size === 0) {
    return "The selected file is empty.";
  }
  if (file.size > MAX_FILE_SIZE) {
    return "The file is larger than the 10 MB limit.";
  }
  return null;
}
