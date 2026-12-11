// `bdk tracker sync`: writes a stage boundary to the change's issue in one read and one batched
// mutation: the stage's publication (the `BDK design` and `BDK plan` comments, each edited in place
// once it exists), a comment and the state; closing the last open sub-issue of a parent closes the
// parent in the same mutation. It never writes the issue's body (ADR-0041).

import { join } from "node:path";

import { shapePlan } from "../../plan/index.ts";
import { hashOf, inputOf, recordPublished } from "../../run/index.ts";
import { CliError } from "../../shared/cli/index.ts";
import { lastScopeLog } from "../domain/body.ts";
import { addedComment, batch, updatedComment } from "../domain/github.ts";
import type { Comment, Issue, IssueState, Write } from "../domain/github.ts";
import {
  canonical,
  COMMENT_LIMIT,
  findPublication,
  formatDesign,
  formatPlan,
  wavesDiagram,
  planFileProblem,
} from "../domain/publication.ts";
import type { Publication, PublishedFile } from "../domain/publication.ts";
import type { SyncResult } from "../schema/sync.ts";
import { readInput, readMeta, runPaths, writeMeta } from "../store/local.ts";
import type { RunPaths } from "../store/local.ts";
import { readPlanFiles, runDir } from "../store/publication.ts";
import { connect, refOf } from "./github.ts";
import type { GitHub, TrackerDeps } from "./github.ts";
import { readIssue } from "./read.ts";
import { summarize } from "./summary.ts";

export interface SyncInput {
  readonly run: string;
  readonly commentFile: string | undefined;
  readonly state: IssueState | undefined;
  /** `design` publishes `issue.md`; `plan` publishes the plan and, with it, `issue.md`. */
  readonly publish: Publication | undefined;
}

/** A publication to write: its comment body and what it records locally. */
interface Draft {
  readonly kind: Publication;
  readonly body: string;
  readonly scopeLog?: string;
}

/** The parent closes with its last open sub-issue. */
function closesParent(issue: Issue, state: IssueState): boolean {
  const { parent } = issue;
  if (state !== "closed" || parent === null || parent.state === "closed") return false;
  return parent.subIssues.every((sub) => sub.ref === issue.ref || sub.state === "closed");
}

function tooLong(kind: Publication, body: string): CliError {
  return new CliError(
    "env/comment-too-long",
    `the BDK ${kind} comment would hold ${String(body.length)} characters; GitHub takes at most ${String(COMMENT_LIMIT)}`,
    kind === "plan"
      ? "Cut the plan into fewer, smaller parts, or split the Change into sub-issues."
      : "Shorten issue.md, or split the Change into sub-issues.",
  );
}

/** The comments the stage publishes, drafted from the run files. */
function drafts(deps: TrackerDeps, root: string, paths: RunPaths, input: SyncInput): Draft[] {
  if (input.publish === undefined) return [];
  const spec = deps.files.readText(join(root, paths.body));
  if (spec === undefined) {
    throw new CliError(
      "env/no-local-copy",
      `nothing to publish: ${paths.body} is missing`,
      "Open the Change first: /bdk:plan #<issue> or /bdk:design #<issue>.",
    );
  }
  const scopeLog = lastScopeLog(
    deps.files.readText(join(root, runDir(input.run), "scope-log.md")) ?? "",
  );
  const out: Draft[] = [{ kind: "design", body: formatDesign(spec, scopeLog), scopeLog }];
  if (input.publish === "plan") {
    const files: PublishedFile[] = readPlanFiles(deps.files, root, input.run);
    if (!files.some((file) => file.path.startsWith("plan/parts/"))) {
      throw new CliError(
        "env/no-plan",
        `nothing to publish: ${runDir(input.run)}/plan/parts/ holds no part`,
        "Run /bdk:plan first.",
      );
    }
    const problem = files.map(planFileProblem).find((each): each is string => each !== null);
    if (problem !== undefined) {
      throw new CliError(
        "env/unpublishable",
        `cannot publish the plan: ${problem}`,
        "Fix the file.",
      );
    }
    const shape = shapePlan(
      files.flatMap((file) => {
        const id = /^plan\/parts\/(\d{2})\.md$/.exec(file.path)?.[1];
        return id === undefined ? [] : [{ id, text: file.text }];
      }),
    );
    const diagram = wavesDiagram(shape.waves, shape.parts);
    out.push({ kind: "plan", body: formatPlan(hashOf("issue.md", spec), files, diagram) });
  }
  for (const draft of out)
    if (draft.body.length > COMMENT_LIMIT) throw tooLong(draft.kind, draft.body);
  return out;
}

/** Fails when someone edited a BDK comment on the tracker since the run last read it. */
function checkBase(local: Issue, remote: Issue, kind: Publication, run: string): void {
  const base = findPublication(local.comments, kind);
  const now = findPublication(remote.comments, kind);
  if (base?.body === now?.body) return;
  throw new CliError(
    "env/comment-changed",
    `the BDK ${kind} comment of ${remote.ref} changed on the tracker since the run last read it`,
    `The tracker wins: run bdk tracker fetch ${remote.ref} --run ${run}, which rebuilds the run from it and keeps the replaced files under replaced/; then publish again.`,
  );
}

function withComment(comments: readonly Comment[], written: Comment): Comment[] {
  const at = comments.findIndex((each) => each.url === written.url);
  return at === -1
    ? [...comments, written]
    : comments.map((each, i) => (i === at ? written : each));
}

function publishWrites(remote: Issue, list: readonly Draft[]): Write[] {
  return list.flatMap((draft): Write[] => {
    const existing = findPublication(remote.comments, draft.kind);
    if (existing === undefined)
      return [
        {
          alias: draft.kind,
          operation: "addComment",
          input: { subjectId: remote.id, body: draft.body },
        },
      ];
    if (canonical(existing.body) === canonical(draft.body)) return [];
    if (existing.id === null) throw new Error(`the ${draft.kind} comment has no id`);
    return [
      {
        alias: draft.kind,
        operation: "updateIssueComment",
        input: { id: existing.id, body: draft.body },
      },
    ];
  });
}

export function sync(deps: TrackerDeps, input: SyncInput): SyncResult {
  const paths = runPaths(input.run);
  const comment =
    input.commentFile === undefined
      ? undefined
      : readInput(deps.files, deps.cwd, "--comment-file", input.commentFile);
  const github: GitHub = connect(deps);
  const local = readMeta(deps.files, github.root, paths);
  const list = drafts(deps, github.root, paths, input);
  const unchanged = { comment: null, state: false, parentClosed: false, published: [] };
  if (list.length === 0 && comment === undefined && input.state === undefined) {
    return { ...summarize(local, paths, 0), written: unchanged };
  }

  const { issue: remote } = readIssue(github, refOf(local.ref, github.repo));
  for (const draft of list) checkBase(local, remote, draft.kind, input.run);

  const state = input.state ?? remote.state;
  const writes: Write[] = publishWrites(remote, list);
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

  let comments: Comment[] = [...remote.comments];
  let commentUrl: string | null = null;
  if (writes.length > 0) {
    const { query, variables } = batch(writes);
    const data = github.graphql(query, variables);
    for (const write of writes) {
      if (write.operation === "addComment")
        comments = withComment(comments, addedComment(data, write.alias));
      if (write.operation === "updateIssueComment")
        comments = withComment(comments, updatedComment(data, write.alias));
    }
    if (comment !== undefined) commentUrl = addedComment(data, "comment").url;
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
  const written: Issue = { ...remote, state, parent, comments };
  writeMeta(deps.files, github.root, paths, written);

  const published = list.map((draft) => {
    const url = findPublication(comments, draft.kind)?.url ?? "";
    const record = recordPublished(deps.files, github.root, input.run, draft.kind, {
      comment: url,
      ...(draft.scopeLog === undefined ? {} : { scopeLog: draft.scopeLog }),
      input: inputOf(deps.files, github.root, input.run, draft.kind),
    });
    const edited = writes.some((write) => write.alias === draft.kind);
    return { kind: draft.kind, url, written: edited, record };
  });
  return {
    ...summarize(written, paths, github.calls()),
    written: { comment: commentUrl, state: stateChanged, parentClosed, published },
  };
}
