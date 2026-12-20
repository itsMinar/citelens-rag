import rateLimit from "express-rate-limit";
import { config } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

function createLimiter({ windowMs, limit, code, skip }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skip,
    handler: (_req, _res, next) => {
      next(ApiError.tooManyRequests("Too many requests. Please try again later.", code));
    },
  });
}

export const globalLimiter = createLimiter({
  windowMs: config.rateLimit.windowMs,
  limit: config.rateLimit.max,
  code: "RATE_LIMITED",
  skip: (req) => req.path.startsWith("/api/health"),
});

export const authLimiter = createLimiter({
  windowMs: config.rateLimit.windowMs,
  limit: config.rateLimit.authMax,
  code: "AUTH_RATE_LIMITED",
});

export const queryLimiter = createLimiter({
  windowMs: config.rateLimit.windowMs,
  limit: config.rateLimit.queryMax,
  code: "QUERY_RATE_LIMITED",
});
