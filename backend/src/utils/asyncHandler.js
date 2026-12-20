/**
 * Wraps an async Express handler so rejected promises are forwarded to the
 * centralized error middleware.
 */
export function asyncHandler(handler) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}
