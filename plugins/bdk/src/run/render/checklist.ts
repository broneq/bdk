// The text of `bdk run checklist`.

import type { ChecklistResult } from "../schema/checklist.ts";

export function renderChecklist(result: ChecklistResult): string {
  if (!result.exists) return `${result.file}: no checklist\n`;
  const { counts } = result;
  const lines = [
    `${result.file}: ${String(counts.items)} items, ${String(counts.closed)} closed. Status: ${String(counts.open)} open, ${String(counts.ok)} ok, ${String(counts.violation)} violation, ${String(counts["n/a"])} n/a.`,
  ];
  if (result.unclosed.length > 0) {
    lines.push("", "not closed:");
    for (const item of result.unclosed) {
      const evidence = item.evidence === "" ? "" : ` - ${item.evidence}`;
      lines.push(`  ${item.id} ${item.status} (${item.kind}): ${item.check}${evidence}`);
    }
  }
  if (result.decided.length > 0) {
    lines.push("", "decided:");
    lines.push(...result.decided.map((item) => `  ${item.id} ${item.status}: ${item.finding}`));
  }
  if (result.problems.length > 0) {
    lines.push("", "problems:", ...result.problems.map((problem) => `  ${problem}`));
  }
  if (result.warnings.length > 0) {
    lines.push("", "warnings:", ...result.warnings.map((warning) => `  ${warning}`));
  }
  return `${lines.join("\n")}\n`;
}
