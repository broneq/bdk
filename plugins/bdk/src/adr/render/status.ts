// The text of `bdk adr status` (ADR-0028).

import type { StatusRecord, StatusResult } from "../schema/status.ts";

function renderRecord(record: StatusRecord): readonly string[] {
  const change =
    record.previous === record.status ? record.status : `${record.previous} -> ${record.status}`;
  const issues = record.issues.map((each) => `${each.issue} ${each.state}`).join(", ");
  const prs = record["implemented-by"];
  return [
    `${record.id}: ${change} (${record.file})`,
    `  issues: ${issues === "" ? "none" : issues}`,
    `  implemented-by: ${prs.length === 0 ? "none" : prs.join(", ")}`,
  ];
}

export function renderStatus(result: StatusResult): string {
  if (result.records.length === 0) {
    return `no accepted ADR lists ${result.issue ?? "the issue"}; nothing written\n`;
  }
  return [
    ...result.records.flatMap(renderRecord),
    `index: ${result.index} ${result.written ? "written" : "unchanged"}`,
    "",
  ].join("\n");
}
