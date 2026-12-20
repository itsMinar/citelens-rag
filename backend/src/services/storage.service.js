import { randomUUID } from "node:crypto";
import { cloudinary, isCloudinaryConfigured } from "../config/cloudinary.js";
import { config } from "../config/env.js";
import { logger } from "../config/logger.js";
import { ApiError } from "../utils/ApiError.js";
import { withRetry } from "../utils/retry.js";

/**
 * Stores the original upload in Cloudinary. In non-production environments
 * without Cloudinary credentials, processing continues without remote storage.
 */
export async function uploadDocumentFile({ buffer, mimetype, userId }) {
  if (!isCloudinaryConfigured) {
    return { provider: "none", publicId: null, url: null };
  }

  const dataUri = `data:${mimetype};base64,${buffer.toString("base64")}`;
  const folder = `${config.cloudinary.folder}/${userId}`;

  try {
    const result = await withRetry(
      () =>
        cloudinary.uploader.upload(dataUri, {
          resource_type: "raw",
          folder,
          public_id: `doc_${randomUUID()}`,
          overwrite: false,
        }),
      { retries: 2, baseDelayMs: 300 },
    );

    return {
      provider: "cloudinary",
      publicId: result.public_id,
      url: result.secure_url,
    };
  } catch (error) {
    throw ApiError.badGateway("Failed to store the uploaded document", "STORAGE_ERROR", error);
  }
}

/**
 * Best-effort removal of a stored file. Failures are logged but do not block
 * deleting the document record.
 */
export async function deleteStoredFile(storage) {
  if (storage?.provider !== "cloudinary" || !storage.publicId || !isCloudinaryConfigured) {
    return;
  }

  try {
    await withRetry(
      () =>
        cloudinary.uploader.destroy(storage.publicId, {
          resource_type: "raw",
          invalidate: true,
        }),
      { retries: 2, baseDelayMs: 300 },
    );
  } catch (error) {
    logger.warn({ err: error, publicId: storage.publicId }, "Failed to delete stored document");
  }
}
