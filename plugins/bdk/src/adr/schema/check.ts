// The `--json` result of `bdk adr check` (ADR-0028).

import { z } from "zod";

import { CHECKS } from "../domain/check.ts";

export const checkSchema = z.strictObject({
  ok: z.boolean(),
  dir: z.string(),
  adrs: z.number().int().nonnegative(),
  modules: z.boolean(),
  problems: z.array(
    z.strictObject({
      check: z.enum(CHECKS),
      adr: z.string().nullable(),
      file: z.string(),
      message: z.string().min(1),
    }),
  ),
});

export type CheckResult = z.infer<typeof checkSchema>;
