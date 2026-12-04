// The `--json` result of `bdk tracker sync`.

import { z } from "zod";

import { issueSummary } from "./issue.ts";

export const syncResult = issueSummary.extend({
  written: z.object({
    /** The body of the local copy replaced the issue's body. */
    body: z.boolean(),
    /** The URL of the comment added, else null. */
    comment: z.string().nullable(),
    /** The issue was closed or reopened. */
    state: z.boolean(),
    /** The parent was closed with its last open sub-issue. */
    parentClosed: z.boolean(),
  }),
});

export type SyncResult = z.infer<typeof syncResult>;
