/**
 * Zod schema for judge evaluation output (pass / reason).
 */

import { z } from "zod";

export const judgeVerdictSchema = z.object({
  pass: z.boolean(),
  reason: z.string(),
});
