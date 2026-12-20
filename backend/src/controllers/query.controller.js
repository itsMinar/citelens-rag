import { logger } from "../config/logger.js";
import {
  NO_CONTEXT_ANSWER,
  answerQuery,
  retrieveContext,
  streamCompletion,
  toSources,
} from "../services/rag.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { mapOpenAIError } from "../utils/openaiErrors.js";

export const createQuery = asyncHandler(async (req, res) => {
  const controller = new AbortController();
  const abortIfDisconnected = () => {
    if (!res.writableEnded) controller.abort();
  };

  res.on("close", abortIfDisconnected);

  try {
    const result = await answerQuery({
      userId: req.user.id,
      query: req.body.query,
      signal: controller.signal,
    });

    if (!res.writableEnded) {
      res.json(result);
    }
  } catch (error) {
    if (controller.signal.aborted) return;
    throw error;
  } finally {
    res.off("close", abortIfDisconnected);
  }
});

export const streamQuery = asyncHandler(async (req, res) => {
  const { query } = req.body;

  // Retrieval runs before SSE headers are sent so failures still return JSON.
  const chunks = await retrieveContext(req.user.id, query);

  res.status(200);
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders?.();

  const sendEvent = (payload) => {
    if (res.writableEnded) return;
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  };

  sendEvent({ type: "sources", sources: toSources(chunks) });

  if (chunks.length === 0) {
    sendEvent({ type: "token", content: NO_CONTEXT_ANSWER, done: false });
    sendEvent({ type: "done", content: "", done: true });
    res.end();
    return;
  }

  const controller = new AbortController();
  const abortIfDisconnected = () => {
    if (!res.writableEnded) controller.abort();
  };

  res.on("close", abortIfDisconnected);

  try {
    for await (const token of streamCompletion({
      query,
      chunks,
      signal: controller.signal,
    })) {
      if (controller.signal.aborted) break;
      sendEvent({ type: "token", content: token, done: false });
    }

    if (!controller.signal.aborted) {
      sendEvent({ type: "done", content: "", done: true });
    }
  } catch (error) {
    if (!controller.signal.aborted) {
      const apiError = mapOpenAIError(error);
      logger.error({ err: error, requestId: req.id }, "Streaming query failed");
      sendEvent({
        type: "error",
        error: apiError.message,
        code: apiError.code,
        done: true,
      });
    }
  } finally {
    res.off("close", abortIfDisconnected);
    if (!res.writableEnded) res.end();
  }
});
