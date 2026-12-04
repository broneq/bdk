// The `--json` result of `bdk adr reject` (ADR-0028).

import { z } from "zod";

export const rejectSchema = z.strictObject({
  removed: z.array(z.strictObject({ id: z.string(), file: z.string() })),
  index: z.string(),
});

export type RejectResult = z.infer<typeof rejectSchema>;
