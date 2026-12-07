// The text of `bdk tracker check`: the problems and the changed acceptance criteria, one per line.

import type { CheckResult } from "../schema/check.ts";

export function renderCheck(result: CheckResult): string {
  const lines = [
    `${result.file}: ${result.problems.length === 0 ? "the format holds" : `${String(result.problems.length)} format problem${result.problems.length === 1 ? "" : "s"}`}`,
  ];
  for (const { where, message } of result.problems) lines.push(`  ${where}: ${message}`);
  const open = result.acChanges.filter((change) => !change.logged);
  if (result.acChanges.length > 0) {
    lines.push(
      `acceptance criteria changed since the last sync: ${String(result.acChanges.length)}, ${String(open.length)} without a scope-log entry`,
    );
    for (const change of result.acChanges) {
      const mark = change.logged ? "logged" : "not logged";
      lines.push(`  ${change.id} (${mark})`);
      lines.push(`    before: ${change.before ?? "(none)"}`);
      lines.push(`    after:  ${change.after ?? "(removed)"}`);
    }
  }
  return `${lines.join("\n")}\n`;
}
