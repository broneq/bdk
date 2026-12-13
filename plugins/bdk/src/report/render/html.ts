// The text of `bdk report html` (#551, #562): the page's path first, so a skill can open it, then
// the facts of its first screen in one line each.

import type { DesignResult, HtmlResult, PlanResult, ReviewResult } from "../schema/html.ts";

const plural = (count: number, noun: string, many = `${noun}s`): string =>
  `${String(count)} ${count === 1 ? noun : many}`;

function verificationLine(verification: PlanResult["verification"]): string {
  return verification === null
    ? "verification: none yet"
    : `verification: ${verification.verdict ?? "no verdict"} (${verification.report}), ${String(verification.blocking)} blocking, ${String(verification.nonBlocking)} non-blocking`;
}

function plan(result: PlanResult): string[] {
  const { files, coverage } = result;
  const lines = [
    `plan: ${String(result.parts)} parts, ${String(result.waves)} waves${result.unplaced.length === 0 ? "" : `, no wave for ${result.unplaced.join(" ")}`}`,
    `files: ${String(files.new)} new, ${String(files.changed)} changed, ${String(files.deleted)} deleted`,
  ];
  if (coverage !== null) {
    const what = coverage.kind === "scenario" ? "scenarios" : "acceptance criteria";
    lines.push(
      `coverage: ${String(coverage.owned)} of ${String(coverage.total)} ${what} owned by one part`,
    );
  }
  lines.push(verificationLine(result.verification), `published: ${result.published ?? "no"}`);
  return lines;
}

function design(result: DesignResult): string[] {
  const split = result.split === null ? "" : `, split into ${plural(result.split, "sub-issue")}`;
  const lines = [
    `design: ${plural(result.criteria, "acceptance criterion", "acceptance criteria")}, ${plural(result.scenarios, "scenario")}, ${plural(result.decisions, "key decision")}, ${plural(result.adrs, "ADR")} proposed${split}`,
    `decided without the user: ${String(result.withoutUser)}`,
  ];
  if (result.needsUser.length > 0) lines.push(`waits for the user: ${result.needsUser.join(" ")}`);
  lines.push(verificationLine(result.verification), `published: ${result.published ?? "no"}`);
  return lines;
}

function review(result: ReviewResult): string[] {
  const { last } = result;
  const lines = [`review: ${plural(result.rounds, "round")}, ${String(result.deferred)} deferred`];
  if (last !== null) {
    const { levels } = last;
    lines.push(
      `round ${String(last.round)}: ${plural(last.findings, "finding")} (${String(levels.blocker)} blocker, ${String(levels["should-fix"])} should-fix, ${String(levels["nice-to-have"])} nice-to-have, ${String(levels["not-a-problem"])} not-a-problem${levels.unleveled > 0 ? `, ${String(levels.unleveled)} unleveled` : ""}), ${String(last.open)} open, spec conformance ${last.spec ?? "none"}`,
    );
  }
  lines.push(
    `e2e: ${result.e2e === null ? "none" : `${result.e2e.verdict} (round ${String(result.e2e.round)})`}`,
    `result: ${result.result ?? "none"}`,
    result.stops.length === 0 ? "close: ready" : `close: not ready: ${result.stops.join("; ")}`,
  );
  return lines;
}

export function renderHtml(result: HtmlResult): string {
  const facts =
    result.stage === "plan"
      ? plan(result)
      : result.stage === "design"
        ? design(result)
        : review(result);
  return `${[`page: ${result.path}`, ...facts].join("\n")}\n`;
}
