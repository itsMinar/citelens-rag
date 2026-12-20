import path from "node:path";
import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";
import { ApiError } from "../utils/ApiError.js";

const SUPPORTED_EXTENSIONS = new Set([".txt", ".pdf", ".docx"]);

function assertFileSignature(extension, buffer) {
  if (extension === ".pdf" && buffer.subarray(0, 5).toString("latin1") !== "%PDF-") {
    throw ApiError.badRequest("File content does not match the PDF format", "INVALID_FILE_CONTENT");
  }

  if (extension === ".docx" && !(buffer[0] === 0x50 && buffer[1] === 0x4b)) {
    throw ApiError.badRequest(
      "File content does not match the DOCX format",
      "INVALID_FILE_CONTENT",
    );
  }

  if (extension === ".txt" && buffer.includes(0)) {
    throw ApiError.badRequest(
      "Text file appears to contain binary content",
      "INVALID_FILE_CONTENT",
    );
  }
}

async function extractPdfText(buffer) {
  let parser;
  try {
    parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    return (result.text ?? "").replace(/^-- \d+ of \d+ --$/gm, "").trim();
  } catch (error) {
    throw new ApiError(422, "Failed to extract text from the PDF document", {
      code: "PDF_EXTRACTION_FAILED",
      cause: error,
    });
  } finally {
    await parser?.destroy().catch(() => {});
  }
}

async function extractDocxText(buffer) {
  try {
    const result = await mammoth.extractRawText({ buffer });
    return result.value ?? "";
  } catch (error) {
    throw new ApiError(422, "Failed to extract text from the DOCX document", {
      code: "DOCX_EXTRACTION_FAILED",
      cause: error,
    });
  }
}

function extractTxtText(buffer) {
  return buffer.toString("utf8").replace(/^\uFEFF/, "");
}

/**
 * Extracts plain text from an uploaded PDF, TXT, or DOCX buffer. Validates
 * that file contents match the claimed extension before parsing.
 */
export async function extractText({ buffer, originalname }) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw ApiError.badRequest("Uploaded file is empty", "EMPTY_FILE");
  }

  const extension = path.extname(originalname ?? "").toLowerCase();
  if (!SUPPORTED_EXTENSIONS.has(extension)) {
    throw ApiError.unsupportedMediaType(
      "Unsupported file type. Only PDF, TXT, and DOCX are allowed.",
      "UNSUPPORTED_FILE_TYPE",
    );
  }

  assertFileSignature(extension, buffer);

  if (extension === ".pdf") return extractPdfText(buffer);
  if (extension === ".docx") return extractDocxText(buffer);
  return extractTxtText(buffer);
}
