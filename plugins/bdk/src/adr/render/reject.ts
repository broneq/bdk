// The text of `bdk adr reject` (ADR-0028).

import type { RejectResult } from "../schema/reject.ts";

export function renderReject(result: RejectResult): string {
  return [
    ...result.removed.map((record) => `${record.id}: rejected, ${record.file} deleted`),
    `index: ${result.index} written`,
    "",
  ].join("\n");
}
