import "dotenv/config";
import { z } from "zod";

const emptyToUndefined = (value) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalString = z.preprocess(emptyToUndefined, z.string().min(1).optional());

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(65535).default(8000)),
    TRUST_PROXY: z.preprocess(
      emptyToUndefined,
      z
        .enum(["true", "false"])
        .default("false")
        .transform((value) => value === "true"),
    ),

    JWT_SECRET: optionalString,
    JWT_EXPIRES_IN: z.preprocess(emptyToUndefined, z.string().default("24h")),
    JWT_ISSUER: z.preprocess(emptyToUndefined, z.string().default("citelens-backend")),
    JWT_AUDIENCE: z.preprocess(emptyToUndefined, z.string().default("citelens-client")),
    BCRYPT_ROUNDS: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().min(10).max(15).default(12),
    ),

    OPENAI_API_KEY: optionalString,
    OPENAI_BASE_URL: z.preprocess(emptyToUndefined, z.url().optional()),
    EMBEDDING_MODEL: z.preprocess(emptyToUndefined, z.string().default("text-embedding-ada-002")),
    LLM_MODEL: z.preprocess(emptyToUndefined, z.string().default("gpt-4o-mini")),
    LLM_TEMPERATURE: z.preprocess(emptyToUndefined, z.coerce.number().min(0).max(2).default(0.2)),
    OPENAI_TIMEOUT_MS: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().min(1000).max(300000).default(60000),
    ),
    OPENAI_MAX_RETRIES: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().min(0).max(5).default(2),
    ),

    CLOUDINARY_CLOUD_NAME: optionalString,
    CLOUDINARY_API_KEY: optionalString,
    CLOUDINARY_API_SECRET: optionalString,
    CLOUDINARY_FOLDER: z.preprocess(emptyToUndefined, z.string().default("rag")),

    DATABASE_URL: optionalString,
    MONGO_MAX_POOL_SIZE: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().min(1).max(100).default(10),
    ),

    CORS_ORIGIN: z.preprocess(emptyToUndefined, z.string().default("http://localhost:3000")),
    UPLOAD_MAX_SIZE_MB: z.preprocess(
      emptyToUndefined,
      z.coerce.number().min(1).max(100).default(10),
    ),
    CHUNK_SIZE: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().min(100).max(4000).default(500),
    ),
    CHUNK_OVERLAP: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().min(0).max(1000).default(50),
    ),
    RETRIEVAL_TOP_K: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().min(1).max(50).default(5),
    ),
    RETRIEVAL_MIN_SCORE: z.preprocess(
      emptyToUndefined,
      z.coerce.number().min(-1).max(1).default(0),
    ),

    RATE_LIMIT_WINDOW_MINUTES: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().min(1).max(1440).default(15),
    ),
    RATE_LIMIT_MAX: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).default(300)),
    AUTH_RATE_LIMIT_MAX: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).default(20)),
    QUERY_RATE_LIMIT_MAX: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().min(1).default(60),
    ),

    LOG_LEVEL: z.preprocess(
      emptyToUndefined,
      z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
    ),
    SHUTDOWN_TIMEOUT_MS: z.preprocess(
      emptyToUndefined,
      z.coerce.number().int().min(1000).max(60000).default(10000),
    ),
  })
  .superRefine((env, ctx) => {
    const cloudinaryFields = [
      env.CLOUDINARY_CLOUD_NAME,
      env.CLOUDINARY_API_KEY,
      env.CLOUDINARY_API_SECRET,
    ];
    const setCount = cloudinaryFields.filter(Boolean).length;
    if (setCount > 0 && setCount < cloudinaryFields.length) {
      ctx.addIssue({
        code: "custom",
        path: ["CLOUDINARY_CLOUD_NAME"],
        message:
          "CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET must be set together",
      });
    }
  });

function parseEnv() {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  const env = parsed.data;

  if (env.NODE_ENV === "production") {
    const missing = [];
    if (!env.JWT_SECRET) missing.push("JWT_SECRET");
    if (!env.OPENAI_API_KEY) missing.push("OPENAI_API_KEY");
    if (!env.DATABASE_URL) missing.push("DATABASE_URL");
    if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) {
      missing.push("CLOUDINARY_CLOUD_NAME/CLOUDINARY_API_KEY/CLOUDINARY_API_SECRET");
    }
    if (missing.length > 0) {
      throw new Error(`Missing required production environment variables: ${missing.join(", ")}`);
    }
    if (env.CORS_ORIGIN.split(",").some((origin) => origin.trim() === "*")) {
      throw new Error("CORS_ORIGIN must not contain '*' in production");
    }
  }

  if (env.CHUNK_OVERLAP >= env.CHUNK_SIZE) {
    throw new Error("CHUNK_OVERLAP must be smaller than CHUNK_SIZE");
  }

  return env;
}

const env = parseEnv();

const isProduction = env.NODE_ENV === "production";
const isTest = env.NODE_ENV === "test";
const DEVELOPMENT_JWT_SECRET = "dev-only-insecure-secret-change-me-now-0123456789";

const corsOrigins = env.CORS_ORIGIN.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const cloudinaryConfigured = Boolean(
  env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET,
);

export const config = Object.freeze({
  env: env.NODE_ENV,
  isProduction,
  isTest,
  isDevelopment: env.NODE_ENV === "development",
  port: env.PORT,
  trustProxy: env.TRUST_PROXY,
  shutdownTimeoutMs: env.SHUTDOWN_TIMEOUT_MS,
  logLevel: env.LOG_LEVEL,
  bcryptRounds: env.BCRYPT_ROUNDS,

  jwt: Object.freeze({
    secret: env.JWT_SECRET ?? DEVELOPMENT_JWT_SECRET,
    usingDevelopmentSecret: !env.JWT_SECRET,
    expiresIn: env.JWT_EXPIRES_IN,
    issuer: env.JWT_ISSUER,
    audience: env.JWT_AUDIENCE,
  }),

  openai: Object.freeze({
    apiKey: env.OPENAI_API_KEY,
    baseURL: env.OPENAI_BASE_URL,
    embeddingModel: env.EMBEDDING_MODEL,
    llmModel: env.LLM_MODEL,
    temperature: env.LLM_TEMPERATURE,
    timeoutMs: env.OPENAI_TIMEOUT_MS,
    maxRetries: env.OPENAI_MAX_RETRIES,
  }),

  cloudinary: Object.freeze({
    configured: cloudinaryConfigured,
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    apiKey: env.CLOUDINARY_API_KEY,
    apiSecret: env.CLOUDINARY_API_SECRET,
    folder: env.CLOUDINARY_FOLDER,
  }),

  db: Object.freeze({
    url: env.DATABASE_URL,
    maxPoolSize: env.MONGO_MAX_POOL_SIZE,
  }),

  cors: Object.freeze({
    origins: Object.freeze(corsOrigins),
    allowAll: corsOrigins.includes("*"),
  }),

  http: Object.freeze({
    jsonLimit: "1mb",
  }),

  upload: Object.freeze({
    maxSizeBytes: Math.floor(env.UPLOAD_MAX_SIZE_MB * 1024 * 1024),
  }),

  retrieval: Object.freeze({
    topK: env.RETRIEVAL_TOP_K,
    minScore: env.RETRIEVAL_MIN_SCORE,
    chunkSize: env.CHUNK_SIZE,
    chunkOverlap: env.CHUNK_OVERLAP,
  }),

  rateLimit: Object.freeze({
    windowMs: env.RATE_LIMIT_WINDOW_MINUTES * 60 * 1000,
    max: env.RATE_LIMIT_MAX,
    authMax: env.AUTH_RATE_LIMIT_MAX,
    queryMax: env.QUERY_RATE_LIMIT_MAX,
  }),
});
