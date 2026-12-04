// The `--json` result of `bdk arch check` (ADR-0028).

import { z } from "zod";

export const CHECKS = ["map", "path", "unmapped", "diagram"] as const;

export const problem = z.object({
  check: z.enum(CHECKS),
  /** The module id, the directory or the region the problem is about; null for the map as a whole. */
  subject: z.string().nullable(),
  message: z.string().min(1),
});

export const checkResult = z.object({
  ok: z.boolean(),
  /** `no-doc` and `no-map`: nothing to check, and `ok` is true. */
  status: z.enum(["checked", "no-doc", "no-map"]),
  file: z.string().min(1),
  modules: z.number().int().nonnegative(),
  problems: z.array(problem),
});

export type Problem = z.infer<typeof problem>;
export type CheckResult = z.infer<typeof checkResult>;
