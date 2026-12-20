import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: false,
    setupFiles: ["./tests/setup.js"],
    include: ["tests/**/*.test.{js,jsx}"],
    css: false,
    restoreMocks: true,
    env: {
      VITE_APP_NAME: "CiteLens",
      VITE_ENABLE_STREAMING: "true",
      VITE_SHOW_SOURCES: "true",
    },
  },
});
