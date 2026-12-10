// `bdk tracker fetch`: one query reads the change's issue into the run's local copy, and
// the first fetch of a run also saves it word for word as the Change's source.

import { sourceText } from "../domain/source.ts";
import type { FetchResult } from "../schema/fetch.ts";
import { runPaths, sourcePath, writeLocal, writeSource } from "../store/local.ts";
import { connect, refOf } from "./github.ts";
import type { TrackerDeps } from "./github.ts";
import { readIssue } from "./read.ts";
import { summarize } from "./summary.ts";

export function fetch(deps: TrackerDeps, input: { ref: string; run: string }): FetchResult {
  const paths = runPaths(input.run);
  const github = connect(deps);
  const { issue } = readIssue(github, refOf(input.ref, github.repo));
  writeLocal(deps.files, github.root, paths, issue);
  const source = sourcePath(input.run);
  const written = writeSource(deps.files, github.root, source, sourceText(issue));
  return { ...summarize(issue, paths, github.calls()), source: { path: source, written } };
}
