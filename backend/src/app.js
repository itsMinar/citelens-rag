import compression from "compression";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { config } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { notFound } from "./middleware/notFound.js";
import { globalLimiter } from "./middleware/rateLimiter.js";
import { requestLogger } from "./middleware/requestLogger.js";
import apiRoutes from "./routes/index.js";
import { ApiError } from "./utils/ApiError.js";

function buildCorsOptions() {
  return {
    origin(origin, callback) {
      if (!origin || config.cors.allowAll || config.cors.origins.includes(origin)) {
        return callback(null, true);
      }
      return callback(ApiError.forbidden("Origin is not allowed by CORS", "CORS_BLOCKED"));
    },
    credentials: !config.cors.allowAll,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Request-ID"],
    exposedHeaders: ["X-Request-ID"],
    maxAge: 86400,
  };
}

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", config.trustProxy);

  app.use(requestLogger);
  app.use(helmet());
  app.use(cors(buildCorsOptions()));
  app.use(
    compression({
      filter: (req, res) => {
        const contentType = String(res.getHeader("Content-Type") ?? "");
        if (contentType.includes("text/event-stream")) return false;
        return compression.filter(req, res);
      },
    }),
  );

  app.use(express.json({ limit: config.http.jsonLimit }));
  app.use(express.urlencoded({ extended: false, limit: config.http.jsonLimit }));

  app.use(globalLimiter);
  app.use("/api", apiRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

export default createApp;
