import OpenAI from "openai";
import { config } from "./env.js";
import { ApiError } from "../utils/ApiError.js";

let client;

/**
 * Lazily creates the OpenAI client so the process can boot (and tests can run)
 * without an API key until an AI-backed endpoint is actually called.
 */
export function getOpenAIClient() {
  if (!config.openai.apiKey) {
    throw ApiError.serviceUnavailable("The AI provider is not configured", "AI_NOT_CONFIGURED");
  }

  if (!client) {
    const options = {
      apiKey: config.openai.apiKey,
      timeout: config.openai.timeoutMs,
      maxRetries: config.openai.maxRetries,
    };
    if (config.openai.baseURL) {
      options.baseURL = config.openai.baseURL;
    }
    client = new OpenAI(options);
  }

  return client;
}

export function resetOpenAIClient() {
  client = undefined;
}
