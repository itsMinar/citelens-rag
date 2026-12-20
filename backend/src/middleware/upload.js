import path from "node:path";
import multer from "multer";
import { config } from "../config/env.js";
import { SUPPORTED_EXTENSIONS, SUPPORTED_MIME_TYPES } from "../constants/index.js";
import { ApiError } from "../utils/ApiError.js";

const uploader = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: config.upload.maxSizeBytes,
    files: 1,
    fields: 5,
  },
  fileFilter: (_req, file, callback) => {
    const mimetype = (file.mimetype ?? "").split(";")[0].trim().toLowerCase();
    const extension = path
      .extname(file.originalname ?? "")
      .toLowerCase()
      .replace(".", "");
    const expectedExtension = SUPPORTED_MIME_TYPES[mimetype];

    if (
      !expectedExtension ||
      !SUPPORTED_EXTENSIONS.includes(extension) ||
      expectedExtension !== extension
    ) {
      return callback(
        ApiError.unsupportedMediaType(
          "Invalid file type. Only PDF, TXT, and DOCX are allowed.",
          "UNSUPPORTED_FILE_TYPE",
        ),
      );
    }

    return callback(null, true);
  },
});

export const uploadSingleFile = uploader.single("file");
