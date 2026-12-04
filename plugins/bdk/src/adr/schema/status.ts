// The `--json` result of `bdk adr status` (ADR-0028).

import { z } from "zod";

import { STATUSES } from "../domain/record.ts";

export const statusSchema = z.strictObject({
  id: z.string(),
  file: z.string(),
  previous: z.enum(STATUSES),
  status: z.enum(STATUSES),
  issues: z.array(z.strictObject({ issue: z.string(), state: z.enum(["open", "closed"]) })),
  "implemented-by": z.array(z.string()),
  index: z.string(),
});

export type StatusResult = z.infer<typeof statusSchema>;
