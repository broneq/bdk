// The text of `bdk rules checklist`: the rows of a part's table in `checklist.md`, ready to paste
// (`docs/bdk/concepts/rules.md`, "The rules checklist").

import type { ChecklistResult } from "../schema/checklist.ts";

/** A table cell: one line, its pipes escaped. */
function cell(text: string): string {
  return text.replace(/\s+/g, " ").replaceAll("|", "\\|").trim();
}

export function renderChecklist(result: ChecklistResult): string {
  const lines = [
    "| Item | Kind | Check | Status | Evidence |",
    "|---|---|---|---|---|",
    ...result.items.map(
      (item) => `| ${item.id} | ${item.kind} | ${cell(item.check)} | ${item.status} |  |`,
    ),
  ];
  if (result.warnings.length > 0) {
    lines.push("", "warnings:", ...result.warnings.map((warning) => `  ${warning}`));
  }
  return `${lines.join("\n")}\n`;
}
