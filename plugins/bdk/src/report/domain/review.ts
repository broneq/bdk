// The review summary page of a Change (#562, ADR-0044): its review rounds - the findings of each
// by level and decision, the checks, the spec conformance and the E2E verdict - the result of the
// review stage and the checklist. Top down, so its first screen is enough to decide whether to
// close: the counts, what stops the close, the blockers of the stage, the findings still open,
// the deferred and accepted ones, the decisions taken without the user and the gaps; then one
// row per round, the findings of each round (the last one open) and the checklist. Pure.

import {
  card,
  cards,
  checklistSection,
  itemsList,
  next,
  plural,
  shell,
  stat,
  stats,
} from "./layout.ts";
import type { IssueMeta } from "./layout.ts";
import { escape, inline, markdown } from "./markdown.ts";
import { sectionItems } from "./summary.ts";

/** The levels of a finding, most severe first, as the findings slice knows them. */
export const LEVELS = ["blocker", "should-fix", "nice-to-have", "not-a-problem"] as const;

/** A finding of a round log, folded: the fields the page shows. */
export interface ReviewFinding {
  readonly id: string;
  readonly summary: string;
  readonly sources: readonly string[];
  readonly file?: string;
  readonly line?: number;
  readonly rule?: string;
  readonly level: string | null;
  readonly decision: string | null;
  readonly issue?: string;
  readonly decisionReason?: string;
}

/** One review round, `review/round-<n>/`. */
export interface Round {
  readonly n: number;
  /** The judge wrote `review.md`: the round is finished. */
  readonly report: boolean;
  readonly findings: readonly ReviewFinding[];
  /** `round.md`, written by the round lead; undefined while the round runs or after a crash. */
  readonly roundFile: string | undefined;
  /** The first line of `e2e/verdict.md`, e.g. `Verdict: PASS`. */
  readonly e2e: string | undefined;
  /** The `verdict` of `spec-conformance.md`, when the verifier wrote one. */
  readonly spec: string | undefined;
  /** The `Status:` of `fixes/result.md`, when the round has a fix pass. */
  readonly fixes: string | undefined;
}

export interface ReviewPage {
  readonly change: string;
  readonly issue: IssueMeta;
  /** In round order. */
  readonly rounds: readonly Round[];
  /** `review/result.md`, written by /bdk:auto-review at the end of the stage. */
  readonly result: string | undefined;
  readonly checklist: string | undefined;
}

const levelOf = (finding: ReviewFinding): string => finding.level ?? "unleveled";
const decisionOf = (finding: ReviewFinding): string => finding.decision ?? "undecided";

/** The `Status:` of a result file, e.g. `done`. */
export function status(text: string | undefined): string | undefined {
  return text === undefined ? undefined : /^Status:\s*(\S+)/m.exec(text)?.[1];
}

/** The first item of a section of `round.md`, e.g. `round-2/spec-conformance.md: verdict: pass`. */
function roundLine(round: Round, section: string): string | undefined {
  return round.roundFile === undefined ? undefined : sectionItems(round.roundFile, section)[0];
}

/** The verdict word of a round line or a verdict line: `pass`, `fail`, `PASS`, `SKIPPED`. */
function verdictWord(line: string | undefined): string | undefined {
  if (line === undefined) return undefined;
  return /(?:verdict|Verdict):\s*([\w-]+)/.exec(line)?.[1] ?? /:\s*([\w-]+)\s*$/.exec(line)?.[1];
}

/** The E2E verdict that holds for the round: its own, or the one it carried over. */
function e2eOf(round: Round): string | undefined {
  if (round.e2e !== undefined) return verdictWord(round.e2e);
  return verdictWord(roundLine(round, "E2E"));
}

/** The last round whose E2E verdict is known, and that verdict. */
export function lastE2e(rounds: readonly Round[]): { round: number; verdict: string } | undefined {
  for (const round of [...rounds].reverse()) {
    const verdict = e2eOf(round);
    if (verdict !== undefined) return { round: round.n, verdict };
  }
  return undefined;
}

/** The spec conformance verdict `round.md` records for the round. */
export function specOf(round: Round): string | undefined {
  return round.spec ?? verdictWord(roundLine(round, "Spec conformance"));
}

const tone = (word: string | undefined): string =>
  word === undefined ? "warn" : /^(pass|skipped)$/i.test(word) ? "good" : "bad";

/** What stops the close of the Change, as text: the rounds first, the stage result last. */
export function closeStops(page: ReviewPage): string[] {
  const last = page.rounds.at(-1);
  if (last === undefined) return ["no review round yet"];
  const stops: string[] = [];
  const crashed = page.rounds.filter((round) => !round.report).map((round) => round.n);
  if (crashed.length > 0) {
    stops.push(`${crashed.map((n) => `round ${String(n)}`).join(", ")} without a report`);
  }
  const undecided = last.findings.filter((finding) => finding.decision === null).length;
  if (undecided > 0)
    stops.push(`${plural(undecided, "finding")} of round ${String(last.n)} without a decision`);
  const fixes = last.findings.filter((finding) => finding.decision === "fix").length;
  if (fixes > 0) stops.push(`${plural(fixes, "finding")} of round ${String(last.n)} to fix`);
  const e2e = lastE2e(page.rounds);
  if (e2e !== undefined && tone(e2e.verdict) === "bad") stops.push(`E2E says ${e2e.verdict}`);
  const spec = specOf(last);
  if (spec !== undefined && tone(spec) === "bad") stops.push(`spec conformance says ${spec}`);
  const result = status(page.result);
  if (page.result !== undefined && result !== "done") {
    stops.push(`review/result.md says ${result ?? "no status"}`);
  }
  return stops;
}

function topStats(page: ReviewPage): string {
  const last = page.rounds.at(-1);
  const all = page.rounds.flatMap((round) => round.findings);
  const tiles = [stat("rounds", String(page.rounds.length), page.rounds.length === 0 ? "bad" : "")];
  if (last !== undefined) {
    const of = (level: string): number => last.findings.filter((f) => levelOf(f) === level).length;
    const open = last.findings.filter((f) => f.decision === null || f.decision === "fix").length;
    tiles.push(
      stat(
        `blockers, round ${String(last.n)}`,
        String(of("blocker")),
        of("blocker") > 0 ? "bad" : "good",
      ),
      stat(
        `should-fix, round ${String(last.n)}`,
        String(of("should-fix")),
        of("should-fix") > 0 ? "warn" : "good",
      ),
      stat("open: undecided or to fix", String(open), open > 0 ? "bad" : "good"),
    );
    const checks = roundLine(last, "Checks");
    if (checks !== undefined) {
      const word = /:\s*([\w-]+)\s*$/.exec(checks)?.[1];
      tiles.push(stat("checks", escape(word ?? "?"), tone(word)));
    }
    const spec = specOf(last);
    tiles.push(stat("spec conformance", escape(spec ?? "none"), tone(spec)));
  }
  const e2e = lastE2e(page.rounds);
  tiles.push(
    stat(
      e2e === undefined ? "E2E" : `E2E, round ${String(e2e.round)}`,
      escape(e2e?.verdict ?? "none"),
      tone(e2e?.verdict),
    ),
  );
  const deferred = all.filter((f) => f.decision === "defer").length;
  tiles.push(stat("deferred", String(deferred), deferred > 0 ? "warn" : ""));
  const result = status(page.result);
  tiles.push(
    stat(
      "review result",
      escape(result ?? "none"),
      result === "done" ? "good" : result === undefined ? "warn" : "bad",
    ),
  );
  return stats(tiles);
}

function nextLine(page: ReviewPage): string {
  const change = escape(page.change);
  const stops = closeStops(page);
  if (stops.length > 0) {
    return next(
      "bad",
      `Not ready: ${stops.map(escape).join("; ")}. <code>/bdk:auto-review ${change}</code> continues the review.`,
    );
  }
  return next(
    "good",
    `Ready: <code>/bdk:close ${change}</code> checks the spec once more and opens the pull request.`,
  );
}

/** The findings, most severe level first, unleveled last; log order within a level. */
function bySeverity(findings: readonly ReviewFinding[]): ReviewFinding[] {
  const order = (f: ReviewFinding): number => {
    const index = LEVELS.findIndex((level) => level === f.level);
    return index === -1 ? LEVELS.length : index;
  };
  return [...findings].sort((a, b) => order(a) - order(b));
}

function place(finding: ReviewFinding): string {
  if (finding.file === undefined) return "";
  return `<code>${escape(finding.line === undefined ? finding.file : `${finding.file}:${String(finding.line)}`)}</code>`;
}

/** A finding as one Markdown line for a card. */
function findingItem(round: number, finding: ReviewFinding): string {
  const at =
    finding.file === undefined
      ? ""
      : ` \`${finding.line === undefined ? finding.file : `${finding.file}:${String(finding.line)}`}\``;
  const tracked = finding.issue === undefined ? "" : ` (${finding.issue})`;
  return `${finding.id}${at} ${finding.summary} - ${levelOf(finding)}, round ${String(round)}${tracked}`;
}

function firstScreen(page: ReviewPage): string {
  const list: string[] = [];
  const blockers = sectionItems(page.result ?? "", "Blockers");
  if (blockers.length > 0)
    list.push(card("Blockers of the stage", itemsList(blockers, inline), true));
  const last = page.rounds.at(-1);
  if (last !== undefined) {
    const open = bySeverity(last.findings)
      .filter((f) => f.decision === null || f.decision === "fix")
      .map((f) => `${findingItem(last.n, f)}, ${decisionOf(f)}`);
    list.push(card(`Open in round ${String(last.n)}`, itemsList(open, inline), open.length > 0));
  }
  const decided = (decision: string): string[] =>
    page.rounds.flatMap((round) =>
      round.findings
        .filter(
          (f) =>
            f.decision === decision &&
            (decision === "defer" || f.level === "blocker" || f.level === "should-fix"),
        )
        .map((f) => findingItem(round.n, f)),
    );
  list.push(card("Deferred", itemsList(decided("defer"), inline)));
  const accepted = decided("accept");
  if (accepted.length > 0)
    list.push(card("Blockers and should-fix accepted as they are", itemsList(accepted, inline)));
  const without = sectionItems(page.result ?? "", "Decisions taken without the user");
  if (without.length > 0)
    list.push(card("Decisions taken without the user", itemsList(without, inline)));
  const gaps = last === undefined ? [] : sectionItems(last.roundFile ?? "", "Gaps");
  if (gaps.length > 0)
    list.push(card(`Gaps of round ${String(last?.n ?? 0)}`, itemsList(gaps, inline), true));
  return cards("open", "What is open", list);
}

function roundsSection(page: ReviewPage): string {
  if (page.rounds.length === 0) {
    return `<section id="rounds"><h2>Rounds</h2><p class="none">No review round yet: <code>/bdk:auto-review ${escape(page.change)}</code> starts the first.</p></section>`;
  }
  const head = `<tr><th>Round</th><th>Findings</th>${LEVELS.map((level) => `<th><span class="level lv-${level}">${level}</span></th>`).join("")}<th>Decisions</th><th>Checks</th><th>Spec</th><th>E2E</th><th>Fix pass</th></tr>`;
  const rows = page.rounds.map((round) => {
    const levels = LEVELS.map(
      (level) => `<td>${String(round.findings.filter((f) => levelOf(f) === level).length)}</td>`,
    ).join("");
    const decisions = ["fix", "accept", "defer", "undecided"]
      .map(
        (decision) =>
          [decision, round.findings.filter((f) => decisionOf(f) === decision).length] as const,
      )
      .filter(([, count]) => count > 0)
      .map(
        ([decision, count]) => `<span class="dc-${decision}">${String(count)} ${decision}</span>`,
      )
      .join(", ");
    const checks = /:\s*([\w-]+)\s*$/.exec(roundLine(round, "Checks") ?? "")?.[1];
    const spec = specOf(round);
    const e2e = e2eOf(round);
    const cell = (word: string | undefined): string =>
      word === undefined
        ? `<td class="muted">-</td>`
        : `<td class="${tone(word) === "bad" ? "bad-text" : ""}">${escape(word)}</td>`;
    return `<tr><th scope="row"><a href="#round-${String(round.n)}">${String(round.n)}</a>${round.report ? "" : ` <span class="badge st-deleted">no report</span>`}</th><td>${String(round.findings.length)}</td>${levels}<td class="decisions">${decisions === "" ? `<span class="muted">-</span>` : decisions}</td>${cell(checks)}${cell(spec)}${cell(e2e)}${cell(round.fixes)}</tr>`;
  });
  return `<section id="rounds"><h2>Rounds</h2><div class="scroll"><table class="rounds"><thead>${head}</thead><tbody>${rows.join("")}</tbody></table></div></section>`;
}

function findingRows(findings: readonly ReviewFinding[]): string {
  if (findings.length === 0) return `<p class="none">No finding.</p>`;
  const rows = bySeverity(findings).map((f) => {
    const decision = decisionOf(f);
    const tracked = f.issue === undefined ? "" : ` ${escape(f.issue)}`;
    const rule = f.rule === undefined ? "" : ` <span class="muted">[${escape(f.rule)}]</span>`;
    return `<tr><td><span class="level lv-${escape(levelOf(f))}">${escape(levelOf(f))}</span></td><td class="dc-${escape(decision)}">${escape(decision)}${tracked}</td><td><code>${escape(f.id)}</code></td><td>${place(f)} ${inline(f.summary)}${rule}</td><td class="muted">${escape(f.sources.join(", "))}</td></tr>`;
  });
  return `<table class="findings"><thead><tr><th>Level</th><th>Decision</th><th>Id</th><th>Finding</th><th>Found by</th></tr></thead><tbody>${rows.join("")}</tbody></table>`;
}

function findingsSection(page: ReviewPage): string {
  if (page.rounds.length === 0) return "";
  const last = page.rounds.at(-1)?.n;
  const rounds = page.rounds.map((round) => {
    const facts = `${plural(round.findings.length, "finding")}${round.report ? "" : ", no report"}`;
    const roundFile =
      round.roundFile === undefined
        ? ""
        : `<details><summary><code>round.md</code></summary><div class="md">${markdown(round.roundFile)}</div></details>`;
    return `<details class="item" id="round-${String(round.n)}"${round.n === last ? " open" : ""}><summary><b>Round ${String(round.n)}</b> <span class="muted">${escape(facts)}</span></summary>${findingRows(round.findings)}${roundFile}</details>`;
  });
  return `<section id="findings"><h2>Findings</h2><p class="legend">Every finding of every round log, its level as the judge set it and its decision as triage took it; the last round is open.</p>${rounds.join("\n")}</section>`;
}

/** The summary page of a reviewed Change. */
export function reviewPage(page: ReviewPage): string {
  return shell({
    kind: "Review",
    change: page.change,
    issue: page.issue,
    nav: [
      ["open", "Open"],
      ["rounds", "Rounds"],
      ...(page.rounds.length === 0 ? [] : [["findings", "Findings"] as const]),
      ...(page.checklist === undefined ? [] : [["checklist", "Checklist"] as const]),
    ],
    top: `${topStats(page)}\n${nextLine(page)}`,
    sections: [
      firstScreen(page),
      roundsSection(page),
      findingsSection(page),
      checklistSection(page.checklist, markdown),
    ],
  });
}
