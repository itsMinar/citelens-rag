import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.js"],
    env: {
      NODE_ENV: "test",
      JWT_SECRET: "test-secret-key-that-is-at-least-32-characters-long",
      LOG_LEVEL: "silent",
      BCRYPT_ROUNDS: "10",
      UPLOAD_MAX_SIZE_MB: "1",
      RATE_LIMIT_MAX: "10000",
      AUTH_RATE_LIMIT_MAX: "10000",
      QUERY_RATE_LIMIT_MAX: "10000",
      OPENAI_API_KEY: "",
      CLOUDINARY_CLOUD_NAME: "",
      CLOUDINARY_API_KEY: "",
      CLOUDINARY_API_SECRET: "",
      DATABASE_URL: "",
    },
  },
});
