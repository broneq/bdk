// The `--json` result of `bdk report html` (#551).

import { z } from "zod";

const count = z.number().int().nonnegative();

export const htmlResult = z.object({
  change: z.string().min(1),
  stage: z.literal("plan"),
  /** The page, relative to the project root. */
  path: z.string().min(1),
  parts: count,
  waves: count,
  /** Parts no wave holds: a frontmatter fault, an unknown dependency or a cycle. */
  unplaced: z.array(z.string()),
  files: z.object({ new: count, changed: count, deleted: count }),
  /** What the parts own and how much of it exactly one part owns; null without issue.md rows. */
  coverage: z.object({ kind: z.enum(["scenario", "ac"]), owned: count, total: count }).nullable(),
  /** The verdict of the last plan report `plan/verify-N.md`; null before the first. */
  verification: z
    .object({
      report: z.string().min(1),
      verdict: z.string().nullable(),
      blocking: count,
      nonBlocking: count,
    })
    .nullable(),
  /** The `BDK plan` comment, when `plan/published.md` names it. */
  published: z.string().nullable(),
});

export type HtmlResult = z.infer<typeof htmlResult>;
