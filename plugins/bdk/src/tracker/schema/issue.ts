// The issue summary every `bdk tracker` command that touches the change's issue prints.

import { z } from "zod";

const state = z.enum(["open", "closed"]);

export const issueSummary = z.object({
  ref: z.string(),
  url: z.string(),
  title: z.string(),
  state,
  parent: z.object({ ref: z.string(), state }).nullable(),
  subIssues: z.array(
    z.object({ ref: z.string(), title: z.string(), state, blockedBy: z.array(z.string()) }),
  ),
  blockedBy: z.array(z.object({ ref: z.string(), state })),
  /** The local copy: the body the run edits and the record of what the tracker holds. */
  files: z.object({ body: z.string(), meta: z.string() }),
  /** The GitHub API calls the command made. */
  calls: z.number().int().nonnegative(),
});

export type IssueSummary = z.infer<typeof issueSummary>;
