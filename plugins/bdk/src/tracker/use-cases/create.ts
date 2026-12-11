// `bdk tracker create`: one REST call creates the change's issue and records it in `issue.json`;
// `issue.md`, the spec the run designed, stays as it is: it is published as a comment (ADR-0041).

import { z } from "zod";

import type { Issue } from "../domain/github.ts";
import { formatRef } from "../domain/ref.ts";
import type { IssueSummary } from "../schema/issue.ts";
import { readInput, runPaths, writeMeta } from "../store/local.ts";
import { connect } from "./github.ts";
import type { TrackerDeps } from "./github.ts";
import { summarize } from "./summary.ts";

const created = z.object({
  node_id: z.string(),
  number: z.number().int(),
  title: z.string(),
  html_url: z.string(),
  body: z.string().nullable(),
});

export function create(
  deps: TrackerDeps,
  input: { title: string; bodyFile: string; run: string },
): IssueSummary {
  const paths = runPaths(input.run);
  const body = readInput(deps.files, deps.cwd, "--body-file", input.bodyFile);
  const github = connect(deps);
  const { owner, name } = github.repo;
  const answer = created.parse(
    github.rest("POST", `repos/${owner}/${name}/issues`, { title: input.title, body }),
  );
  // The new issue has no parent, sub-issue, blocker, comment or artifact yet, so no read follows.
  const issue: Issue = {
    id: answer.node_id,
    ref: formatRef({ ...github.repo, number: answer.number }),
    title: answer.title,
    state: "open",
    url: answer.html_url,
    body: answer.body ?? "",
    parent: null,
    subIssues: [],
    blockedBy: [],
    comments: [],
    artifacts: [],
  };
  writeMeta(deps.files, github.root, paths, issue);
  return summarize(issue, paths, github.calls());
}
