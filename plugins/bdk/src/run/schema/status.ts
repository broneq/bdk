// The `--json` result of `bdk run status` (`docs/bdk/concepts/run-state.md`).

import { z } from "zod";

import { PART_STATUSES, STAGES, STEPS } from "../domain/status.ts";

export const statusResult = z.object({
  /** The Change, a directory of `.bdk/runs/`. */
  change: z.string(),
  stage: z.enum(STAGES),
  step: z.enum(STEPS).nullable(),
  row: z.number().int().min(1).max(9).nullable(),
  round: z.number().int().positive().nullable(),
  reason: z.string(),
  stale: z.array(z.object({ file: z.string(), why: z.string() })),
  parts: z.array(
    z.object({
      id: z.string(),
      status: z.enum(PART_STATUSES),
      attempts: z.number().int().nonnegative(),
      reason: z.string().nullable(),
    }),
  ),
  warnings: z.array(z.string()),
});

export type StatusResult = z.infer<typeof statusResult>;
