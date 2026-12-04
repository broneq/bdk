// The text of `bdk adr accept` (ADR-0028).

import type { AcceptResult } from "../schema/accept.ts";

export function renderAccept(result: AcceptResult): string {
  return [
    ...result.records.map((record) => {
      const change = record.previous === "accepted" ? "accepted" : `${record.previous} -> accepted`;
      const issues = record.issues.length === 0 ? "none" : record.issues.join(", ");
      return `${record.id}: ${change} (${record.file}), issues: ${issues}`;
    }),
    `index: ${result.index} written`,
    "",
  ].join("\n");
}
