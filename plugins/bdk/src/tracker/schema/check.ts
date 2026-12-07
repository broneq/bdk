// The `--json` result of `bdk tracker check` (`docs/bdk/concepts/tracker-specs.md`, "Checking the
// body").

import { z } from "zod";

export const checkResult = z.object({
  file: z.string(),
  ok: z.boolean(),
  problems: z.array(z.object({ where: z.string(), message: z.string() })),
  acChanges: z.array(
    z.object({
      id: z.string(),
      before: z.string().nullable(),
      after: z.string().nullable(),
      logged: z.boolean(),
    }),
  ),
});

export type CheckResult = z.infer<typeof checkResult>;
