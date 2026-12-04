// The text of `bdk adr for` (ADR-0028): one line per binding record, the path to open first.

import type { ForResult } from "../schema/for.ts";

export function renderFor(result: ForResult): string {
  const lines =
    result.adrs.length === 0 ? [`no ADR in force binds these paths (index: ${result.index})`] : [];
  for (const adr of result.adrs) {
    const scope =
      adr.governs === null
        ? "whole system"
        : `matches ${adr.matched.join(", ") || adr.governs.join(", ")}`;
    lines.push(`${adr.id} ${adr.status} ${adr.file}: ${adr.title} [${scope}]`);
  }
  if (result.unreadable.length > 0) {
    lines.push(`unreadable, run bdk adr check: ${result.unreadable.join(", ")}`);
  }
  return `${lines.join("\n")}\n`;
}
