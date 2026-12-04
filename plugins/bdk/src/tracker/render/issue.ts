// The text form of the issue summary.

import type { IssueSummary } from "../schema/issue.ts";

export function renderIssue(issue: IssueSummary): string {
  const lines = [`${issue.ref} (${issue.state}): ${issue.title}`, issue.url];
  if (issue.parent !== null) lines.push(`parent: ${issue.parent.ref} (${issue.parent.state})`);
  for (const blocker of issue.blockedBy) {
    lines.push(`blocked by: ${blocker.ref} (${blocker.state})`);
  }
  for (const sub of issue.subIssues) {
    const waits = sub.blockedBy.length === 0 ? "" : `, blocked by ${sub.blockedBy.join(", ")}`;
    lines.push(`sub-issue: ${sub.ref} (${sub.state}${waits}): ${sub.title}`);
  }
  lines.push(`local copy: ${issue.files.body}, ${issue.files.meta}`);
  lines.push(`GitHub calls: ${String(issue.calls)}`);
  return `${lines.join("\n")}\n`;
}
