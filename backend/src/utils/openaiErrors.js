import { ApiError } from "./ApiError.js";

/**
 * Translates OpenAI SDK errors into safe, stable API errors without leaking
 * provider internals to clients.
 */
export function mapOpenAIError(error) {
  if (error instanceof ApiError) return error;

  const name = error?.name ?? "";
  const status = error?.status;

  if (name === "AbortError" || name === "APIUserAbortError" || error?.code === "ABORT_ERR") {
    return new ApiError(499, "Request was cancelled", {
      code: "REQUEST_CANCELLED",
      cause: error,
    });
  }

  if (name === "APIConnectionTimeoutError" || error?.code === "ETIMEDOUT") {
    return ApiError.gatewayTimeout("The AI provider timed out", "AI_TIMEOUT", error);
  }

  if (status === 429) {
    return ApiError.serviceUnavailable(
      "The AI provider is rate limited. Please try again shortly.",
      "AI_RATE_LIMITED",
      error,
    );
  }

  if (status === 401 || status === 403) {
    return ApiError.serviceUnavailable(
      "The AI provider is not properly configured",
      "AI_CONFIGURATION_ERROR",
      error,
    );
  }

  if (typeof status === "number" && status >= 400 && status < 500) {
    return ApiError.badGateway("The AI provider rejected the request", "AI_PROVIDER_ERROR", error);
  }

  return ApiError.badGateway("The AI provider is unavailable", "AI_PROVIDER_ERROR", error);
}
