// The `--json` result of `bdk adr status` (ADR-0028).

import { z } from "zod";

import { STATUSES } from "../domain/record.ts";

const recordSchema = z.strictObject({
  id: z.string(),
  file: z.string(),
  previous: z.enum(STATUSES),
  status: z.enum(STATUSES),
  issues: z.array(z.strictObject({ issue: z.string(), state: z.enum(["open", "closed"]) })),
  "implemented-by": z.array(z.string()),
});

export const statusSchema = z.strictObject({
  /** The issue of `--issue`; null when the record was named. */
  issue: z.string().nullable(),
  records: z.array(recordSchema),
  index: z.string(),
  written: z.boolean(),
});

export type StatusRecord = z.infer<typeof recordSchema>;
export type StatusResult = z.infer<typeof statusSchema>;
