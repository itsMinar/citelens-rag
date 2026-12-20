import jwt from "jsonwebtoken";
import { config } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

export function signAccessToken(user) {
  return jwt.sign({ email: user.email }, config.jwt.secret, {
    subject: String(user.id),
    expiresIn: config.jwt.expiresIn,
    issuer: config.jwt.issuer,
    audience: config.jwt.audience,
  });
}

export function verifyAccessToken(token) {
  try {
    const payload = jwt.verify(token, config.jwt.secret, {
      issuer: config.jwt.issuer,
      audience: config.jwt.audience,
    });

    if (typeof payload !== "object" || !payload.sub || !payload.email) {
      throw ApiError.unauthorized("Invalid access token", "TOKEN_INVALID");
    }

    return payload;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error?.name === "TokenExpiredError") {
      throw ApiError.unauthorized("Access token has expired", "TOKEN_EXPIRED");
    }
    throw ApiError.unauthorized("Invalid access token", "TOKEN_INVALID");
  }
}
