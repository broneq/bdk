// The text of `bdk adr index` (ADR-0028).

import type { IndexResult } from "../schema/index.ts";

export function renderIndexResult(result: IndexResult): string {
  const count = `${String(result.adrs)} ADR${result.adrs === 1 ? "" : "s"}`;
  const lines = [`index: ${result.file}, ${count}, ${result.changed ? "written" : "unchanged"}`];
  if (result.skipped.length > 0) {
    lines.push("left out, unreadable:");
    for (const skipped of result.skipped) {
      lines.push(`  ${skipped.id} ${skipped.file}: ${skipped.problems.join("; ")}`);
    }
  }
  return `${lines.join("\n")}\n`;
}
