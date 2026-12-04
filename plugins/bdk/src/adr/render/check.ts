// The text of `bdk adr check` (ADR-0028): the verdict first, then one line per problem.

import type { CheckResult } from "../schema/check.ts";

export function renderCheck(result: CheckResult): string {
  const count = result.problems.length;
  const verdict = count === 0 ? "ok" : `${String(count)} problem${count === 1 ? "" : "s"}`;
  const map = result.modules ? "" : ", no module map";
  const lines = [`adr: ${String(result.adrs)} in ${result.dir}${map}, ${verdict}`];
  for (const problem of result.problems) {
    lines.push(`  ${problem.check} ${problem.adr ?? "-"} ${problem.file}: ${problem.message}`);
  }
  return `${lines.join("\n")}\n`;
}
