export class ApiError extends Error {
  constructor(statusCode, message, { code = "ERROR", details, cause } = {}) {
    super(message, cause !== undefined ? { cause } : undefined);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace?.(this, ApiError);
  }

  static badRequest(message = "Bad request", code = "BAD_REQUEST", details) {
    return new ApiError(400, message, { code, details });
  }

  static unauthorized(message = "Authentication required", code = "UNAUTHORIZED") {
    return new ApiError(401, message, { code });
  }

  static forbidden(
    message = "You do not have permission to perform this action",
    code = "FORBIDDEN",
  ) {
    return new ApiError(403, message, { code });
  }

  static notFound(message = "Resource not found", code = "NOT_FOUND") {
    return new ApiError(404, message, { code });
  }

  static conflict(message = "Resource already exists", code = "CONFLICT") {
    return new ApiError(409, message, { code });
  }

  static payloadTooLarge(message = "Payload is too large", code = "PAYLOAD_TOO_LARGE") {
    return new ApiError(413, message, { code });
  }

  static unsupportedMediaType(message = "Unsupported media type", code = "UNSUPPORTED_MEDIA_TYPE") {
    return new ApiError(415, message, { code });
  }

  static unprocessableEntity(
    message = "Unable to process the provided content",
    code = "UNPROCESSABLE_ENTITY",
  ) {
    return new ApiError(422, message, { code });
  }

  static tooManyRequests(message = "Too many requests", code = "RATE_LIMITED") {
    return new ApiError(429, message, { code });
  }

  static badGateway(message = "Upstream service error", code = "BAD_GATEWAY", cause) {
    return new ApiError(502, message, { code, cause });
  }

  static serviceUnavailable(
    message = "Service temporarily unavailable",
    code = "SERVICE_UNAVAILABLE",
    cause,
  ) {
    return new ApiError(503, message, { code, cause });
  }

  static gatewayTimeout(message = "Upstream service timed out", code = "GATEWAY_TIMEOUT", cause) {
    return new ApiError(504, message, { code, cause });
  }

  static internal(message = "Internal server error", cause) {
    const error = new ApiError(500, message, { code: "INTERNAL_ERROR", cause });
    error.isOperational = false;
    return error;
  }
}
