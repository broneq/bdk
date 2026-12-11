// The `--json` result of `bdk tracker sync`.

import { z } from "zod";

import { issueSummary } from "./issue.ts";

export const syncResult = issueSummary.extend({
  written: z.object({
    /** The URL of the comment added, else null. */
    comment: z.string().nullable(),
    /** The issue was closed or reopened. */
    state: z.boolean(),
    /** The parent was closed with its last open sub-issue. */
    parentClosed: z.boolean(),
    /**
     * Each document of `--publish`: where it went, its URL, whether it was added or edited, its
     * record.
     */
    published: z.array(
      z.object({
        kind: z.enum(["design", "plan", "review"]),
        /** A comment, or an issue artifact when `tracker.publish` is `artifacts` (ADR-0045). */
        carrier: z.enum(["comment", "artifact"]),
        url: z.string(),
        /** False when the comment or artifact already held the same text. */
        written: z.boolean(),
        /** The publication record, `design/published.md` or `plan/published.md`; null for the review. */
        record: z.string().nullable(),
      }),
    ),
  }),
});

export type SyncResult = z.infer<typeof syncResult>;
