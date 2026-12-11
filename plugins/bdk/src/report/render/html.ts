// The text of `bdk report html` (#551): the page's path first, so a skill can open it, then the
// facts of its first screen in one line each.

import type { HtmlResult } from "../schema/html.ts";

export function renderHtml(result: HtmlResult): string {
  const { files, coverage, verification } = result;
  const lines = [
    `page: ${result.path}`,
    `plan: ${String(result.parts)} parts, ${String(result.waves)} waves${result.unplaced.length === 0 ? "" : `, no wave for ${result.unplaced.join(" ")}`}`,
    `files: ${String(files.new)} new, ${String(files.changed)} changed, ${String(files.deleted)} deleted`,
  ];
  if (coverage !== null) {
    const what = coverage.kind === "scenario" ? "scenarios" : "acceptance criteria";
    lines.push(
      `coverage: ${String(coverage.owned)} of ${String(coverage.total)} ${what} owned by one part`,
    );
  }
  lines.push(
    verification === null
      ? "verification: none yet"
      : `verification: ${verification.verdict ?? "no verdict"} (${verification.report}), ${String(verification.blocking)} blocking, ${String(verification.nonBlocking)} non-blocking`,
  );
  lines.push(`published: ${result.published ?? "no"}`);
  return `${lines.join("\n")}\n`;
}
