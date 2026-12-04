// The summary of the change's issue the commands print after reading or writing it.

import type { Issue } from "../domain/github.ts";
import type { IssueSummary } from "../schema/issue.ts";
import type { RunPaths } from "../store/local.ts";

export function summarize(issue: Issue, paths: RunPaths, calls: number): IssueSummary {
  return {
    ref: issue.ref,
    url: issue.url,
    title: issue.title,
    state: issue.state,
    parent: issue.parent === null ? null : { ref: issue.parent.ref, state: issue.parent.state },
    subIssues: issue.subIssues.map(({ ref, title, state, blockedBy }) => ({
      ref,
      title,
      state,
      blockedBy: [...blockedBy],
    })),
    blockedBy: issue.blockedBy.map(({ ref, state }) => ({ ref, state })),
    files: { body: paths.body, meta: paths.meta },
    calls,
  };
}
