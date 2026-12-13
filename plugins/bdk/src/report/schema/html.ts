// The `--json` result of `bdk report html` (#551, #562): one shape per stage, told apart by `stage`.

import { z } from "zod";

const count = z.number().int().nonnegative();

/** The verdict of the last verification report of the stage; null before the first. */
const verification = z
  .object({
    report: z.string().min(1),
    verdict: z.string().nullable(),
    blocking: count,
    nonBlocking: count,
  })
  .nullable();

const common = {
  change: z.string().min(1),
  /** The page, relative to the project root. */
  path: z.string().min(1),
};

export const planResult = z.object({
  ...common,
  stage: z.literal("plan"),
  parts: count,
  waves: count,
  /** Parts no wave holds: a frontmatter fault, an unknown dependency or a cycle. */
  unplaced: z.array(z.string()),
  files: z.object({ new: count, changed: count, deleted: count }),
  /** What the parts own and how much of it exactly one part owns; null without issue.md rows. */
  coverage: z.object({ kind: z.enum(["scenario", "ac"]), owned: count, total: count }).nullable(),
  verification,
  /** The `BDK plan` comment, when `plan/published.md` names it. */
  published: z.string().nullable(),
});

export const designResult = z.object({
  ...common,
  stage: z.literal("design"),
  /** The acceptance criteria in force, struck ones left out. */
  criteria: count,
  scenarios: count,
  decisions: count,
  /** The `- ADR:` bullets of `### Living documentation`. */
  adrs: count,
  /** The pieces of `design/split.json`; null without a split. */
  split: count.nullable(),
  /** The `Decided without the user:` lines. */
  withoutUser: count,
  /** The scope-log entries that wait for the user. */
  needsUser: z.array(z.string()),
  verification,
  /** The `BDK design` comment, when `design/published.md` names it. */
  published: z.string().nullable(),
});

const levels = z.object({
  blocker: count,
  "should-fix": count,
  "nice-to-have": count,
  "not-a-problem": count,
  unleveled: count,
});

export const reviewResult = z.object({
  ...common,
  stage: z.literal("review"),
  rounds: count,
  /** The last round's findings; null before the first round. */
  last: z
    .object({
      round: count,
      findings: count,
      levels,
      /** Undecided or decided `fix`. */
      open: count,
      spec: z.string().nullable(),
    })
    .nullable(),
  /** The E2E verdict that holds: of the last round that ran or carried one. */
  e2e: z.object({ round: count, verdict: z.string() }).nullable(),
  /** Findings decided `defer`, every round. */
  deferred: count,
  /** The `Status:` of `review/result.md`; null before /bdk:auto-review wrote it. */
  result: z.string().nullable(),
  /** What stops the close; empty when /bdk:close can run. */
  stops: z.array(z.string()),
});

export const htmlResult = z.discriminatedUnion("stage", [planResult, designResult, reviewResult]);

export type PlanResult = z.infer<typeof planResult>;
export type DesignResult = z.infer<typeof designResult>;
export type ReviewResult = z.infer<typeof reviewResult>;
export type HtmlResult = z.infer<typeof htmlResult>;
