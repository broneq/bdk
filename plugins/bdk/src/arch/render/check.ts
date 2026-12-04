// The text of `bdk arch check` (ADR-0028), written for a model reading a Bash result: the verdict
// first, then one line per problem.

import type { CheckResult } from "../schema/check.ts";

export function renderCheck(result: CheckResult): string {
  if (result.status === "no-doc") {
    return `arch: ok, ${result.file} does not exist; nothing to check\n`;
  }
  if (result.status === "no-map") {
    return `arch: ok, ${result.file} holds no yaml bdk-architecture block; nothing to check\n`;
  }
  const count = result.problems.length;
  const modules = `${String(result.modules)} module${result.modules === 1 ? "" : "s"}`;
  const verdict = count === 0 ? "ok" : `${String(count)} problem${count === 1 ? "" : "s"}`;
  const lines = [`arch: ${result.file}, ${modules}, ${verdict}`];
  for (const problem of result.problems) lines.push(`  ${problem.check}: ${problem.message}`);
  return `${lines.join("\n")}\n`;
}
