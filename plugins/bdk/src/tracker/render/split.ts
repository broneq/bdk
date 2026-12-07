// The text form of `bdk tracker split`.

import type { SplitResult } from "../schema/split.ts";
import { renderIssue } from "./issue.ts";

export function renderSplit(result: SplitResult): string {
  const lines = result.split.map(
    (sub) =>
      `${sub.key}: ${sub.ref} ${sub.created ? "created" : "already a sub-issue"}, design: ${sub.design}`,
  );
  for (const { blocked, blocker } of result.relationsAdded) {
    lines.push(`${blocked} blocked by ${blocker}`);
  }
  return `${lines.join("\n")}\n${renderIssue(result)}`;
}
