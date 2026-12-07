// `bdk tracker check`: the format of the local copy `issue.md` and the acceptance criteria that
// changed against the last synced body without a scope-log entry after the last gate (ADR-0031).
// Reads no tracker: a stage runs it before a paid verifier pass.

import { bodyProblems, changedAcs, loggedAcs } from "../domain/body.ts";
import type { CheckResult } from "../schema/check.ts";
import { readCheckFiles } from "../store/check.ts";
import { runPaths } from "../store/local.ts";
import type { TrackerDeps } from "./github.ts";

export function check(deps: Pick<TrackerDeps, "files" | "cwd">, run: string): CheckResult {
  const paths = runPaths(run);
  const read = readCheckFiles(deps.files, deps.cwd, paths);
  const problems = bodyProblems(read.body);
  const acChanges =
    read.base === undefined
      ? []
      : changedAcs(read.base, read.body, loggedAcs(read.scopeLog, read.approved));
  return {
    file: paths.body,
    ok: problems.length === 0 && acChanges.every((change) => change.logged),
    problems: problems.map((problem) => ({ ...problem })),
    acChanges: acChanges.map((change) => ({ ...change })),
  };
}
