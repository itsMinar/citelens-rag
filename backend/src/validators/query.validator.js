import { z } from "zod";

export const querySchema = z.object({
  query: z
    .string()
    .trim()
    .min(1, "Query is required")
    .max(2000, "Query must be at most 2000 characters"),
});
