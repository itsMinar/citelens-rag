import { ApiError } from "../utils/ApiError.js";
import { verifyAccessToken } from "../services/token.service.js";

export function authenticate(req, _res, next) {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return next(ApiError.unauthorized("Authentication required", "AUTH_REQUIRED"));
  }

  const token = authorization.slice("Bearer ".length).trim();
  if (!token) {
    return next(ApiError.unauthorized("Authentication required", "AUTH_REQUIRED"));
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: String(payload.sub), email: payload.email };
    return next();
  } catch (error) {
    return next(error);
  }
}
