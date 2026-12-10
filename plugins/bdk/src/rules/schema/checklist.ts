// The `--json` result of `bdk rules checklist` (`docs/bdk/concepts/rules.md`).

import { z } from "zod";

import { STAGES } from "../domain/rule.ts";

export const checklistSchema = z.strictObject({
  stage: z.enum(STAGES),
  part: z.string().nullable(),
  files: z.array(z.string()),
  items: z.array(
    z.strictObject({
      id: z.string(),
      rule: z.string(),
      kind: z.literal("rule"),
      check: z.string(),
      status: z.literal("open"),
    }),
  ),
  warnings: z.array(z.string()),
});

export type ChecklistResult = z.infer<typeof checklistSchema>;
