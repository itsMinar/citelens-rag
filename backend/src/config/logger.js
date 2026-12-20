import pino from "pino";
import { config } from "./env.js";

const usePrettyTransport = config.isDevelopment;

const transport = usePrettyTransport
  ? {
      target: "pino-pretty",
      options: {
        colorize: true,
        translateTime: "SYS:standard",
        ignore: "pid,hostname",
        singleLine: false,
      },
    }
  : undefined;

export const logger = pino({
  level: config.isTest ? "silent" : config.logLevel,
  base: { service: "citelens-backend", env: config.env },
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "res.headers['set-cookie']",
      "password",
      "*.password",
      "passwordHash",
      "*.passwordHash",
      "req.body.password",
      "body.password",
    ],
    censor: "[REDACTED]",
  },
  ...(transport ? { transport } : {}),
});
