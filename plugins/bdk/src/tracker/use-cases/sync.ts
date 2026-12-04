// `bdk tracker sync`: writes a stage boundary to the change's issue in one read and one batched
// mutation: the body edited in the local copy, a gate comment and the state; closing the last
// open sub-issue of a parent closes the parent in the same mutation (ADR-0028).

import { join } from "node:path";

import { CliError } from "../../shared/cli/index.ts";
import { addedComment, batch } from "../domain/github.ts";
import type { Issue, IssueState, Write } from "../domain/github.ts";
import type { SyncResult } from "../schema/sync.ts";
import { readInput, readLocal, runPaths, writeLocal } from "../store/local.ts";
import { connect, refOf } from "./github.ts";
import type { TrackerDeps } from "./github.ts";
import { readIssue } from "./read.ts";
import { summarize } from "./summary.ts";

export interface SyncInput {
  readonly run: string;
  readonly commentFile: string | undefined;
  readonly state: IssueState | undefined;
}

/** The parent closes with its last open sub-issue. */
function closesParent(issue: Issue, state: IssueState): boolean {
  const { parent } = issue;
  if (state !== "closed" || parent === null || parent.state === "closed") return false;
  return parent.subIssues.every((sub) => sub.ref === issue.ref || sub.state === "closed");
}

export function sync(deps: TrackerDeps, input: SyncInput): SyncResult {
  const paths = runPaths(input.run);
  const comment =
    input.commentFile === undefined
      ? undefined
      : readInput(deps.files, deps.cwd, "--comment-file", input.commentFile);
  const github = connect(deps);
  const local = readLocal(deps.files, github.root, paths);
  const edited = local.body !== local.issue.body;
  const unchanged = { body: false, comment: null, state: false, parentClosed: false };
  if (!edited && comment === undefined && input.state === undefined) {
    return { ...summarize(local.issue, paths, 0), written: unchanged };
  }

  const { issue: remote } = readIssue(github, refOf(local.issue.ref, github.repo));
  if (edited && remote.body !== local.issue.body) {
    // The run's base becomes GitHub's body, so the next sync after the merge goes through.
    const remotePath = join(paths.body, "..", "issue.remote.md");
    writeLocal(deps.files, github.root, { ...paths, body: remotePath }, remote);
    throw new CliError(
      "env/body-changed",
      `the body of ${remote.ref} changed on GitHub since the local copy was read; GitHub's body is in ${remotePath}`,
      `Merge it into ${paths.body}, keeping the run's edits, then run bdk tracker sync again.`,
    );
  }

  const state = input.state ?? remote.state;
  const writes: Write[] = [];
  if (edited) {
    writes.push({
      alias: "body",
      operation: "updateIssue",
      input: { id: remote.id, body: local.body },
    });
  }
  if (comment !== undefined) {
    writes.push({
      alias: "comment",
      operation: "addComment",
      input: { subjectId: remote.id, body: comment },
    });
  }
  const stateChanged = state !== remote.state;
  if (stateChanged) {
    writes.push(
      state === "closed"
        ? {
            alias: "state",
            operation: "closeIssue",
            input: { issueId: remote.id, stateReason: "COMPLETED" },
          }
        : { alias: "state", operation: "reopenIssue", input: { issueId: remote.id } },
    );
  }
  const parentClosed = closesParent(remote, state);
  if (parentClosed && remote.parent !== null) {
    writes.push({
      alias: "parent",
      operation: "closeIssue",
      input: { issueId: remote.parent.id, stateReason: "COMPLETED" },
    });
  }

  let commentUrl: string | null = null;
  if (writes.length > 0) {
    const { query, variables } = batch(writes);
    const data = github.graphql(query, variables);
    if (comment !== undefined) commentUrl = addedComment(data, "comment");
  }

  const parent =
    remote.parent === null
      ? null
      : {
          ...remote.parent,
          state: parentClosed ? ("closed" as const) : remote.parent.state,
          subIssues: remote.parent.subIssues.map((sub) =>
            sub.ref === remote.ref ? { ...sub, state } : sub,
          ),
        };
  const written: Issue = { ...remote, body: edited ? local.body : remote.body, state, parent };
  writeLocal(deps.files, github.root, paths, written);
  return {
    ...summarize(written, paths, github.calls()),
    written: { body: edited, comment: commentUrl, state: stateChanged, parentClosed },
  };
}
