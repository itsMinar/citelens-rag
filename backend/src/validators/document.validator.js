import { z } from "zod";

export const documentIdSchema = z.object({
  id: z.string().trim().min(1, "Document id is required").max(100),
});
