// The text of `bdk adr status` (ADR-0028).

import type { StatusResult } from "../schema/status.ts";

export function renderStatus(result: StatusResult): string {
  const change =
    result.previous === result.status ? result.status : `${result.previous} -> ${result.status}`;
  const issues = result.issues.map((each) => `${each.issue} ${each.state}`).join(", ");
  const prs = result["implemented-by"];
  return [
    `${result.id}: ${change} (${result.file})`,
    `issues: ${issues === "" ? "none" : issues}`,
    `implemented-by: ${prs.length === 0 ? "none" : prs.join(", ")}`,
    `index: ${result.index} written`,
    "",
  ].join("\n");
}
