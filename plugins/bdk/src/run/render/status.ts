// The text of `bdk run status`, written for a model reading a Bash result: the stage of the
// Change on one line, one line per stale file and per part.

import type { StatusResult } from "../schema/status.ts";

function where(result: StatusResult): string {
  if (result.row === null) return result.stage;
  const step = result.step === null ? "" : ` ${result.step}`;
  const round = result.round === null ? "" : `, round ${String(result.round)}`;
  return `${result.stage}${step} (row ${String(result.row)}${round})`;
}

export function renderStatus(result: StatusResult): string {
  const lines = [`change ${result.change}: ${where(result)}: ${result.reason}`];
  for (const { file, why } of result.stale) lines.push(`  stale: ${file} (${why})`);
  lines.push(`parts:${result.parts.length === 0 ? " none" : ""}`);
  const statusWidth = Math.max(0, ...result.parts.map((part) => part.status.length));
  for (const part of result.parts) {
    const reason = part.reason === null ? "" : `  ${part.reason}`;
    lines.push(
      `  ${part.id}  ${part.status.padEnd(statusWidth)}  attempts ${String(part.attempts)}${reason}`,
    );
  }
  if (result.warnings.length > 0) {
    lines.push("warnings:");
    for (const warning of result.warnings) lines.push(`  ${warning}`);
  }
  return `${lines.join("\n")}\n`;
}
