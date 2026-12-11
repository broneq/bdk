// The plan of a Change as other slices read it (`docs/bdk/concepts/stages.md`): each part with
// its title, files, owned scenarios or AC ids, patterns and wave, and the waves `depends-on`
// gives. The summary page (`bdk report html`) and the `BDK plan` comment's waves diagram read
// it; `bdk plan check` stays the one judge of whether the plan is sound.

import { resolve } from "node:path";

import { CliError } from "../../shared/cli/index.ts";
import type { Files } from "../../shared/fs/index.ts";
import { checkPlan } from "../domain/check.ts";
import type { Wave } from "../domain/check.ts";
import {
  readDeleted,
  readIssueAcs,
  readIssueScenarios,
  readPart,
  readPatternItems,
  readTitle,
} from "../domain/part.ts";
import type { PatternItem } from "../domain/part.ts";
import { readPartFiles } from "../store/parts.ts";

export type { PatternItem } from "../domain/part.ts";

export interface PlanPart {
  readonly id: string;
  /** The part's `#` heading without `Part NN:`. */
  readonly title: string;
  /** The part file as written. */
  readonly text: string;
  readonly dependsOn: readonly string[];
  readonly files: readonly string[];
  /** The `files` a task deletes (`Delete <path>`). */
  readonly deleted: readonly string[];
  readonly tasks: number;
  /** The scenario names the part owns. */
  readonly scenarios: readonly string[];
  /** The AC ids the part owns. */
  readonly acs: readonly string[];
  /** The text after every `Verified by:` of its tasks. */
  readonly verifiedBy: readonly string[];
  readonly patterns: readonly PatternItem[];
  /** Null when a fault, an unknown dependency or a cycle keeps it out of every wave. */
  readonly wave: number | null;
}

export interface PlanShape {
  /** In id order. */
  readonly parts: readonly PlanPart[];
  readonly waves: readonly Wave[];
  /** The issue's scenario names and AC ids; null without an issue text. */
  readonly issue: { readonly scenarios: readonly string[]; readonly acs: readonly string[] } | null;
}

/** No part limit applies: the shape only orders the parts. */
const NO_LIMITS = {
  maxTasks: Number.MAX_SAFE_INTEGER,
  maxFiles: Number.MAX_SAFE_INTEGER,
  maxBytes: Number.MAX_SAFE_INTEGER,
  maxContextTokens: Number.MAX_SAFE_INTEGER,
};

/** The shape of a plan from its part files' texts and, when given, its issue's text. */
export function shapePlan(
  files: readonly { readonly id: string; readonly text: string }[],
  issueText?: string,
): PlanShape {
  const parts = files.map(({ id, text }) => ({ text, part: readPart(id, text) }));
  const checked = checkPlan(
    parts.map((each) => each.part),
    [],
    NO_LIMITS,
  );
  const waveOf = new Map(checked.parts.map((part) => [part.id, part.wave]));
  return {
    parts: parts
      .map(({ text, part }) => ({
        id: part.id,
        title: readTitle(text),
        text,
        dependsOn: part.dependsOn,
        files: part.files,
        deleted: readDeleted(text, part.files),
        tasks: part.tasks,
        scenarios: part.scenarios.map((scenario) => scenario.name),
        acs: part.acs,
        verifiedBy: part.verifiedBy,
        patterns: readPatternItems(text) ?? [],
        wave: waveOf.get(part.id) ?? null,
      }))
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
    waves: checked.waves,
    issue:
      issueText === undefined
        ? null
        : { scenarios: readIssueScenarios(issueText) ?? [], acs: readIssueAcs(issueText) },
  };
}

/** What reading a plan needs from the OS. */
export interface ReadPlanDeps {
  readonly files: Files;
  readonly cwd: string;
}

/** The shape of the plan in the parts directory `dir`, with the issue at `issue` when given. */
export function readPlan(deps: ReadPlanDeps, dir: string, issue?: string): PlanShape {
  const { parts } = readPartFiles(deps.files, deps.cwd, dir);
  let issueText: string | undefined;
  if (issue !== undefined) {
    issueText = deps.files.readText(resolve(deps.cwd, issue));
    if (issueText === undefined) {
      throw new CliError(
        "env/issue-missing",
        `the issue file ${issue} does not exist`,
        "Pass the issue.md of the Change: .bdk/runs/<change>/issue.md.",
      );
    }
  }
  return shapePlan(parts, issueText);
}
