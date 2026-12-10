// `bdk plan check <dir> [--issue <file>]`: the parts of a plan checked against the configured part
// limits and, with `--issue`, against the scenarios (or AC ids) of the Change's issue
// (`docs/bdk/concepts/stages.md`). Plan faults are the answer; only a missing directory or issue
// file and a missing or invalid configuration are errors.

import { resolve } from "node:path";

import { loadConfig } from "../../config/index.ts";
import type { ConfigDeps } from "../../config/index.ts";
import { CliError } from "../../shared/cli/index.ts";
import { checkPlan } from "../domain/check.ts";
import type { IssueScenarios, Limits } from "../domain/check.ts";
import { readIssueAcs, readIssueScenarios, readPart } from "../domain/part.ts";
import type { CheckResult } from "../schema/check.ts";
import { readPartFiles } from "../store/parts.ts";

/** What the plan slice needs from the OS: the configuration's and the file system. */
export type PlanDeps = ConfigDeps;

const MISSING = { settings: ".bdk/settings.yaml" } as const;

function limits(deps: PlanDeps): Limits {
  const config = loadConfig(deps);
  if (config.status === "not-configured") {
    throw new CliError(
      "env/not-configured",
      `BDK is not configured in ${config.root}: ${config.missing.map((name) => MISSING[name]).join(" and ")} missing`,
      "Run /bdk:setup.",
    );
  }
  if (config.status === "invalid") {
    const count = config.problems.length;
    throw new CliError(
      "env/config-invalid",
      `the BDK configuration has ${String(count)} problem${count === 1 ? "" : "s"}`,
      "Run bdk config check.",
    );
  }
  const part = config.settings.plan.part;
  return { maxTasks: part["max-tasks"], maxFiles: part["max-files"], maxBytes: part["max-bytes"] };
}

function issueScenarios(deps: PlanDeps, path: string): IssueScenarios {
  const text = deps.files.readText(resolve(deps.cwd, path));
  if (text === undefined) {
    throw new CliError(
      "env/issue-missing",
      `the issue file ${path} does not exist`,
      "Pass the issue.md of the Change: .bdk/runs/<change>/issue.md.",
    );
  }
  return { path, names: readIssueScenarios(text), acs: readIssueAcs(text) };
}

/** Checks the plan in `dir`; with `issue`, the path of the Change's issue body, its scenarios too. */
export function check(deps: PlanDeps, dir: string, issue?: string): CheckResult {
  const applied = limits(deps);
  const { parts, strays } = readPartFiles(deps.files, deps.cwd, dir);
  const scenarios = issue === undefined ? undefined : issueScenarios(deps, issue);
  const checked = checkPlan(
    parts.map(({ id, text }) => readPart(id, text)),
    strays,
    applied,
    scenarios,
  );
  return {
    ok: checked.problems.length === 0,
    limits: applied,
    issue:
      scenarios === undefined
        ? null
        : {
            path: scenarios.path,
            scenarios: [...(scenarios.names ?? [])],
            acs: [...scenarios.acs],
          },
    parts: checked.parts.map((part) => ({ ...part, dependsOn: [...part.dependsOn] })),
    waves: checked.waves.map((wave) => ({ ...wave, parts: [...wave.parts] })),
    problems: checked.problems.map((problem) => ({ ...problem, parts: [...problem.parts] })),
  };
}
