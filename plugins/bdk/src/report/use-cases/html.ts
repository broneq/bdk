// `bdk report html <change> --stage plan|design|review` (#551, #562, ADR-0044): renders the
// summary page of a stage of a Change from its run files and writes it to `<stage>/summary.html`.
// The plan page reads `issue.md`, `issue.json`, the parts, `plan/overview.md`, `checklist.md`, the
// last `plan/verify-N.md` and `plan/published.md`, and the project only to tell a new file from a
// changed one; the design page `issue.md`, `scope-log.md`, the last `design/verify-N.md`,
// `design/published.md` and `design/split.json`; the review page every `review/round-N/` (its
// findings log, `review.md`, `round.md`, `e2e/verdict.md`, `fixes/result.md`), `review/result.md`
// and `checklist.md`.

import { join } from "node:path";

import { listFindings } from "../../findings/index.ts";
import { readPlan } from "../../plan/index.ts";
import { CliError } from "../../shared/cli/index.ts";
import type { Files } from "../../shared/fs/index.ts";
import { readFrontmatter } from "../../shared/frontmatter/index.ts";
import { designPage, designShape, openScopeEntries } from "../domain/design.ts";
import type { SplitPiece } from "../domain/design.ts";
import { planPage } from "../domain/page.ts";
import type { VerifyReport } from "../domain/page.ts";
import { coverage, plannedFiles, sectionItems } from "../domain/summary.ts";
import { closeStops, lastE2e, LEVELS, reviewPage, specOf, status } from "../domain/review.ts";
import type { ReviewFinding, Round } from "../domain/review.ts";
import type { DesignResult, HtmlResult, PlanResult, ReviewResult } from "../schema/html.ts";
import {
  fileExists,
  partsExist,
  readRunFile,
  roundNumbers,
  RUNS_DIR,
  runExists,
  runPath,
  verifyPasses,
  writePage,
} from "../store/html.ts";

export interface ReportDeps {
  readonly files: Files;
  readonly cwd: string;
}

/** The stages with a summary page. */
export const STAGES = ["plan", "design", "review"] as const;
export type Stage = (typeof STAGES)[number];

/** The page of a stage, relative to the run directory. */
export const pagePath = (stage: Stage): string => `${stage}/summary.html`;

/** A change is joined into paths: no dots, no separators. */
const CHANGE = /^[a-z0-9][a-z0-9-]*$/;

function issueMeta(text: string | undefined): { title?: string; ref?: string; url?: string } {
  if (text === undefined) return {};
  try {
    const data = JSON.parse(text) as Record<string, unknown>;
    const pick = (key: string): Record<string, string> =>
      typeof data[key] === "string" ? { [key]: data[key] } : {};
    return { ...pick("title"), ...pick("ref"), ...pick("url") };
  } catch {
    return {};
  }
}

function frontmatterString(text: string | undefined, key: string): string | undefined {
  if (text === undefined) return undefined;
  const read = readFrontmatter(text);
  if ("fault" in read) return undefined;
  const value = read.data[key];
  return typeof value === "string" ? value : undefined;
}

function lastReport(
  deps: ReportDeps,
  change: string,
  stage: "plan" | "design",
): VerifyReport | undefined {
  const pass = verifyPasses(deps.files, deps.cwd, change, stage).at(-1);
  if (pass === undefined) return undefined;
  const path = `${stage}/verify-${String(pass)}.md`;
  const text = readRunFile(deps.files, deps.cwd, change, path) ?? "";
  return {
    path,
    verdict: frontmatterString(text, "verdict"),
    mustAddress: sectionItems(text, "Must address"),
    shouldConsider: sectionItems(text, "Should consider"),
  };
}

function verification(
  change: string,
  verify: VerifyReport | undefined,
): PlanResult["verification"] {
  return verify === undefined
    ? null
    : {
        report: join(RUNS_DIR, change, verify.path),
        verdict: verify.verdict ?? null,
        blocking: verify.mustAddress.length,
        nonBlocking: verify.shouldConsider.length,
      };
}

/** Renders and writes the summary page of `stage` of `change`. */
export function html(deps: ReportDeps, change: string, stage: Stage = "plan"): HtmlResult {
  if (!CHANGE.test(change)) {
    throw new CliError(
      "usage/invalid-argument",
      `the change must match ${CHANGE.source}, not ${change}`,
      "Pass the Change's directory name under .bdk/runs/.",
    );
  }
  const run = join(RUNS_DIR, change);
  if (!runExists(deps.files, deps.cwd, change)) {
    throw new CliError(
      "env/no-change",
      `${run} does not exist`,
      "Pass a Change of .bdk/runs/, or open one with /bdk:plan #<issue>.",
    );
  }
  const issuePath = join(run, "issue.md");
  if (readRunFile(deps.files, deps.cwd, change, "issue.md") === undefined) {
    throw new CliError(
      "env/issue-missing",
      `${issuePath} does not exist`,
      `Open the Change first: /bdk:${stage === "plan" ? "plan" : "design"} ${change}.`,
    );
  }
  if (stage === "design") return design(deps, change);
  if (stage === "review") return review(deps, change);
  return plan(deps, change);
}

function plan(deps: ReportDeps, change: string): PlanResult {
  const run = join(RUNS_DIR, change);
  const issuePath = join(run, "issue.md");
  const noPlan = (): CliError =>
    new CliError(
      "env/no-plan",
      `${run}/plan/parts/ holds no part`,
      `Plan the Change first: /bdk:plan ${change}.`,
    );
  if (!partsExist(deps.files, deps.cwd, change)) throw noPlan();
  const shape = readPlan(deps, join(run, "plan", "parts"), issuePath);
  if (shape.parts.length === 0) throw noPlan();
  const files = plannedFiles(shape, (path) => fileExists(deps.files, deps.cwd, path));
  const verify = lastReport(deps, change, "plan");
  const published = frontmatterString(
    readRunFile(deps.files, deps.cwd, change, "plan/published.md"),
    "comment",
  );
  const page = planPage({
    change,
    issue: issueMeta(readRunFile(deps.files, deps.cwd, change, "issue.json")),
    shape,
    files,
    overview: readRunFile(deps.files, deps.cwd, change, "plan/overview.md"),
    checklist: readRunFile(deps.files, deps.cwd, change, "checklist.md"),
    verify,
    published,
  });
  const path = writePage(deps.files, deps.cwd, change, pagePath("plan"), page);
  const covered = coverage(shape);
  const count = (state: string): number => files.filter((file) => file.state === state).length;
  return {
    change,
    stage: "plan",
    path,
    parts: shape.parts.length,
    waves: shape.waves.length,
    unplaced: shape.parts.filter((part) => part.wave === null).map((part) => part.id),
    files: { new: count("new"), changed: count("changed"), deleted: count("deleted") },
    coverage:
      covered === null || covered.rows.length === 0
        ? null
        : { kind: covered.kind, owned: covered.owned, total: covered.rows.length },
    verification: verification(change, verify),
    published: published ?? null,
  };
}

function splitPieces(text: string | undefined): SplitPiece[] | undefined {
  if (text === undefined) return undefined;
  try {
    const data = JSON.parse(text) as { "sub-issues"?: unknown };
    const pieces = Array.isArray(data["sub-issues"]) ? (data["sub-issues"] as unknown[]) : [];
    return pieces.flatMap((piece): SplitPiece[] => {
      if (typeof piece !== "object" || piece === null) return [];
      const record = piece as Record<string, unknown>;
      const text = (key: string): string => (typeof record[key] === "string" ? record[key] : "");
      const blockedBy = Array.isArray(record["blocked-by"])
        ? record["blocked-by"].filter((key): key is string => typeof key === "string")
        : [];
      return [{ key: text("key"), title: text("title"), design: text("design"), blockedBy }];
    });
  } catch {
    return [];
  }
}

function design(deps: ReportDeps, change: string): DesignResult {
  const read = (path: string): string | undefined =>
    readRunFile(deps.files, deps.cwd, change, path);
  const shape = designShape(read("issue.md") ?? "");
  if (shape.scenarios.length === 0 && !shape.splitScenarios && shape.decisions.length === 0) {
    throw new CliError(
      "env/no-design",
      `${join(RUNS_DIR, change, "issue.md")} holds no acceptance scenario and no key decision`,
      `Design the Change first: /bdk:design ${change}.`,
    );
  }
  const split = splitPieces(read("design/split.json"));
  const verify = lastReport(deps, change, "design");
  const published = frontmatterString(read("design/published.md"), "comment");
  const needsUser = openScopeEntries(read("scope-log.md") ?? "");
  const page = designPage({
    change,
    issue: issueMeta(read("issue.json")),
    shape,
    split,
    verify,
    published,
    needsUser,
  });
  return {
    change,
    stage: "design",
    path: writePage(deps.files, deps.cwd, change, pagePath("design"), page),
    criteria: shape.criteria.filter((each) => !each.struck).length,
    scenarios: shape.scenarios.length,
    decisions: shape.decisions.length,
    adrs: shape.living.filter((item) => item.startsWith("ADR:")).length,
    split: split === undefined ? null : split.length,
    withoutUser: shape.flags.filter((flag) => flag.kind === "Decided without the user").length,
    needsUser,
    verification: verification(change, verify),
    published: published ?? null,
  };
}

function round(deps: ReportDeps, change: string, n: number): Round {
  const dir = `review/round-${String(n)}`;
  const read = (path: string): string | undefined =>
    readRunFile(deps.files, deps.cwd, change, `${dir}/${path}`);
  const view = listFindings(deps.files, {
    log: runPath(deps.cwd, change, `${dir}/findings.jsonl`),
  });
  const findings = view.findings.map((finding): ReviewFinding => ({
    id: finding.id,
    summary: finding.summary,
    sources: finding.sources,
    level: finding.level,
    decision: finding.decision,
    ...(finding.file === undefined ? {} : { file: finding.file }),
    ...(finding.line === undefined ? {} : { line: finding.line }),
    ...(finding.rule === undefined ? {} : { rule: finding.rule }),
    ...(finding.issue === undefined ? {} : { issue: finding.issue }),
  }));
  const verdict = read("e2e/verdict.md")
    ?.split("\n")
    .find((line) => line.trim() !== "")
    ?.trim();
  return {
    n,
    report: read("review.md") !== undefined,
    findings,
    roundFile: read("round.md"),
    e2e: verdict,
    spec: frontmatterString(read("spec-conformance.md"), "verdict"),
    fixes: status(read("fixes/result.md")),
  };
}

function review(deps: ReportDeps, change: string): ReviewResult {
  const numbers = roundNumbers(deps.files, deps.cwd, change);
  if (numbers.length === 0) {
    throw new CliError(
      "env/no-review",
      `${join(RUNS_DIR, change, "review")}/ holds no round`,
      `Review the Change first: /bdk:auto-review ${change}.`,
    );
  }
  const rounds = numbers.map((n) => round(deps, change, n));
  const result = readRunFile(deps.files, deps.cwd, change, "review/result.md");
  const reviewed = {
    change,
    issue: issueMeta(readRunFile(deps.files, deps.cwd, change, "issue.json")),
    rounds,
    result,
    checklist: readRunFile(deps.files, deps.cwd, change, "checklist.md"),
  };
  const last = rounds.at(-1);
  const levelCount = (level: string): number =>
    last?.findings.filter((finding) => (finding.level ?? "unleveled") === level).length ?? 0;
  return {
    change,
    stage: "review",
    path: writePage(deps.files, deps.cwd, change, pagePath("review"), reviewPage(reviewed)),
    rounds: rounds.length,
    last:
      last === undefined
        ? null
        : {
            round: last.n,
            findings: last.findings.length,
            levels: {
              blocker: levelCount(LEVELS[0]),
              "should-fix": levelCount(LEVELS[1]),
              "nice-to-have": levelCount(LEVELS[2]),
              "not-a-problem": levelCount(LEVELS[3]),
              unleveled: levelCount("unleveled"),
            },
            open: last.findings.filter(
              (finding) => finding.decision === null || finding.decision === "fix",
            ).length,
            spec: specOf(last) ?? null,
          },
    e2e: lastE2e(rounds) ?? null,
    deferred: rounds.flatMap((each) => each.findings).filter((f) => f.decision === "defer").length,
    result: status(result) ?? null,
    stops: closeStops(reviewed),
  };
}
