// `bdk report html <change> --stage plan` (#551, ADR-0044): renders the plan summary page of a
// Change from its run files - `issue.md`, `issue.json`, the parts, `plan/overview.md`,
// `checklist.md`, the last `plan/verify-N.md` and `plan/published.md` - and writes it to
// `plan/summary.html`. It reads the project only to tell a new file from a changed one.

import { join } from "node:path";

import { readPlan } from "../../plan/index.ts";
import { CliError } from "../../shared/cli/index.ts";
import type { Files } from "../../shared/fs/index.ts";
import { readFrontmatter } from "../../shared/frontmatter/index.ts";
import { planPage } from "../domain/page.ts";
import type { VerifyReport } from "../domain/page.ts";
import { coverage, plannedFiles, sectionItems } from "../domain/summary.ts";
import type { HtmlResult } from "../schema/html.ts";
import {
  fileExists,
  partsExist,
  readRunFile,
  RUNS_DIR,
  runExists,
  verifyPasses,
  writePage,
} from "../store/html.ts";

export interface ReportDeps {
  readonly files: Files;
  readonly cwd: string;
}

/** The page of the plan stage, relative to the run directory. */
export const PLAN_PAGE = "plan/summary.html";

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

function lastReport(deps: ReportDeps, change: string): VerifyReport | undefined {
  const pass = verifyPasses(deps.files, deps.cwd, change).at(-1);
  if (pass === undefined) return undefined;
  const path = `plan/verify-${String(pass)}.md`;
  const text = readRunFile(deps.files, deps.cwd, change, path) ?? "";
  return {
    path,
    verdict: frontmatterString(text, "verdict"),
    mustAddress: sectionItems(text, "Must address"),
    shouldConsider: sectionItems(text, "Should consider"),
  };
}

/** Renders and writes the plan summary of `change`. */
export function html(deps: ReportDeps, change: string): HtmlResult {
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
      `Open the Change first: /bdk:plan ${change}.`,
    );
  }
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
  const verify = lastReport(deps, change);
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
  const path = writePage(deps.files, deps.cwd, change, PLAN_PAGE, page);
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
    verification:
      verify === undefined
        ? null
        : {
            report: join(run, verify.path),
            verdict: verify.verdict ?? null,
            blocking: verify.mustAddress.length,
            nonBlocking: verify.shouldConsider.length,
          },
    published: published ?? null,
  };
}
