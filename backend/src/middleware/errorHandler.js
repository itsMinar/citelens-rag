import mongoose from "mongoose";
import multer from "multer";
import { ZodError } from "zod";
import { config } from "../config/env.js";
import { logger } from "../config/logger.js";
import { ApiError } from "../utils/ApiError.js";

function normalizeError(error) {
  if (error instanceof ApiError) return error;

  if (error instanceof ZodError) {
    return ApiError.badRequest(
      "Validation failed",
      "VALIDATION_ERROR",
      error.issues.map((issue) => ({
        path: issue.path.join(".") || "body",
        message: issue.message,
      })),
    );
  }

  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      const maxMb = Math.round(config.upload.maxSizeBytes / (1024 * 1024));
      return ApiError.payloadTooLarge(
        `File is too large. Maximum allowed size is ${maxMb}MB.`,
        "FILE_TOO_LARGE",
      );
    }
    return ApiError.badRequest("Invalid file upload", "INVALID_UPLOAD");
  }

  if (error instanceof mongoose.Error.ValidationError) {
    return ApiError.badRequest("Invalid data provided", "VALIDATION_ERROR");
  }

  if (error instanceof mongoose.Error.CastError) {
    return ApiError.badRequest("Invalid identifier format", "INVALID_IDENTIFIER");
  }

  if (error?.code === 11000) {
    return ApiError.conflict("A resource with these values already exists", "DUPLICATE_RESOURCE");
  }

  if (error?.type === "entity.parse.failed") {
    return ApiError.badRequest("Invalid JSON in request body", "INVALID_JSON");
  }

  if (error?.type === "entity.too.large" || error?.status === 413) {
    return ApiError.payloadTooLarge("Request body is too large", "PAYLOAD_TOO_LARGE");
  }

  const status = Number(error?.status ?? error?.statusCode);
  if (status >= 400 && status < 500) {
    return new ApiError(status, "Request could not be processed", {
      code: "BAD_REQUEST",
      cause: error,
    });
  }

  return ApiError.internal("Internal server error", error);
}

export function errorHandler(error, req, res, _next) {
  const apiError = normalizeError(error);

  if (res.headersSent) {
    logger.error({ err: error, requestId: req.id }, "Error after response headers were sent");
    if (!res.writableEnded) res.end();
    return;
  }

  const logContext = {
    err: error,
    code: apiError.code,
    statusCode: apiError.statusCode,
    requestId: req.id,
  };

  if (apiError.statusCode >= 500) {
    logger.error(logContext, "Request failed");
  } else {
    logger.warn(logContext, "Request failed");
  }

  const body = {
    error: apiError.message,
    code: apiError.code,
    requestId: req.id,
  };

  if (apiError.details !== undefined) {
    body.details = apiError.details;
  }

  res.status(apiError.statusCode).json(body);
}
