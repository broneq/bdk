// `bdk tracker fetch`: one query reads the change's issue into the run's local copy.

import type { IssueSummary } from "../schema/issue.ts";
import { runPaths, writeLocal } from "../store/local.ts";
import { connect, refOf } from "./github.ts";
import type { TrackerDeps } from "./github.ts";
import { readIssue } from "./read.ts";
import { summarize } from "./summary.ts";

export function fetch(deps: TrackerDeps, input: { ref: string; run: string }): IssueSummary {
  const paths = runPaths(input.run);
  const github = connect(deps);
  const { issue } = readIssue(github, refOf(input.ref, github.repo));
  writeLocal(deps.files, github.root, paths, issue);
  return summarize(issue, paths, github.calls());
}
