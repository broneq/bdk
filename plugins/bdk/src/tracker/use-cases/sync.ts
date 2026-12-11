// `bdk tracker sync`: writes a stage boundary to the change's issue: the stage's documents (the
// `BDK design`, `BDK plan` and `BDK review`, each edited in place once it exists), a comment and
// the state; closing the last open sub-issue of a parent closes the parent in the same mutation.
// The documents are comments, batched with the comment and the state into one GraphQL mutation
// after one read, or issue artifacts when `tracker.publish` is `artifacts` (ADR-0045): one REST
// read of the artifacts and one REST write per changed document, and the GraphQL read and write
// only for a comment or a state. It never writes the issue's body (ADR-0041).

import { join } from "node:path";

import { shapePlan } from "../../plan/index.ts";
import { hashOf, inputOf, recordPublished } from "../../run/index.ts";
import { CliError } from "../../shared/cli/index.ts";
import { artifactPath, artifactsPath, newArtifact, parseArtifact } from "../domain/artifact.ts";
import type { Artifact } from "../domain/artifact.ts";
import { lastScopeLog } from "../domain/body.ts";
import { addedComment, batch, updatedComment } from "../domain/github.ts";
import type { Comment, Issue, IssueState, Write } from "../domain/github.ts";
import {
  canonical,
  COMMENT_LIMIT,
  findPublication,
  formatDesign,
  formatPlan,
  formatReview,
  wavesDiagram,
  planFileProblem,
} from "../domain/publication.ts";
import type { Document, PublishedFile } from "../domain/publication.ts";
import type { IssueRef } from "../domain/ref.ts";
import type { SyncResult } from "../schema/sync.ts";
import { readInput, readMeta, runPaths, writeMeta } from "../store/local.ts";
import type { RunPaths } from "../store/local.ts";
import { readPlanFiles, readRunFile, runDir } from "../store/publication.ts";
import { connect, refOf } from "./github.ts";
import type { GitHub, TrackerDeps } from "./github.ts";
import { readArtifacts, readIssue } from "./read.ts";
import { summarize } from "./summary.ts";

export interface SyncInput {
  readonly run: string;
  readonly commentFile: string | undefined;
  readonly state: IssueState | undefined;
  /**
   * `design` publishes `issue.md`; `plan` the plan and, with it, `issue.md`; `review`
   * `review/result.md` and, with it, `issue.md`.
   */
  readonly publish: Document | undefined;
}

/** A document to write: its body and what it records locally. */
interface Draft {
  readonly kind: Document;
  readonly body: string;
  readonly scopeLog?: string;
}

type Carrier = "comment" | "artifact";

/** The parent closes with its last open sub-issue. */
function closesParent(issue: Issue, state: IssueState): boolean {
  const { parent } = issue;
  if (state !== "closed" || parent === null || parent.state === "closed") return false;
  return parent.subIssues.every((sub) => sub.ref === issue.ref || sub.state === "closed");
}

function tooLong(kind: Document, body: string): CliError {
  return new CliError(
    "env/comment-too-long",
    `the BDK ${kind} comment would hold ${String(body.length)} characters; GitHub takes at most ${String(COMMENT_LIMIT)}`,
    kind === "plan"
      ? "Cut the plan into fewer, smaller parts, split the Change into sub-issues, or publish to issue artifacts (tracker.publish: artifacts)."
      : `Shorten ${kind === "design" ? "issue.md" : "review/result.md"}, split the Change into sub-issues, or publish to issue artifacts (tracker.publish: artifacts).`,
  );
}

function planDraft(deps: TrackerDeps, root: string, run: string, spec: string): Draft {
  const files: PublishedFile[] = readPlanFiles(deps.files, root, run);
  if (!files.some((file) => file.path.startsWith("plan/parts/"))) {
    throw new CliError(
      "env/no-plan",
      `nothing to publish: ${runDir(run)}/plan/parts/ holds no part`,
      "Run /bdk:plan first.",
    );
  }
  const problem = files.map(planFileProblem).find((each): each is string => each !== null);
  if (problem !== undefined) {
    throw new CliError("env/unpublishable", `cannot publish the plan: ${problem}`, "Fix the file.");
  }
  const shape = shapePlan(
    files.flatMap((file) => {
      const id = /^plan\/parts\/(\d{2})\.md$/.exec(file.path)?.[1];
      return id === undefined ? [] : [{ id, text: file.text }];
    }),
  );
  const diagram = wavesDiagram(shape.waves, shape.parts);
  return { kind: "plan", body: formatPlan(hashOf("issue.md", spec), files, diagram) };
}

function reviewDraft(deps: TrackerDeps, root: string, run: string): Draft {
  const result = readRunFile(deps.files, root, run, "review/result.md");
  if (result === undefined) {
    throw new CliError(
      "env/no-review",
      `nothing to publish: ${runDir(run)}/review/result.md is missing`,
      "Run /bdk:auto-review first.",
    );
  }
  return { kind: "review", body: formatReview(result) };
}

/** The documents the stage publishes, drafted from the run files: the design always among them. */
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
  if (input.publish === "plan") out.push(planDraft(deps, root, input.run, spec));
  if (input.publish === "review") out.push(reviewDraft(deps, root, input.run));
  return out;
}

/**
 * Fails when someone edited a BDK document on the tracker since the run last read it: `base` is
 * what the run read or wrote last, `now` what the tracker holds.
 */
function checkBase<T extends { readonly body: string }>(
  base: readonly T[],
  now: readonly T[],
  kind: Document,
  carrier: Carrier,
  ref: string,
  run: string,
): void {
  if (findPublication(base, kind)?.body === findPublication(now, kind)?.body) return;
  throw new CliError(
    "env/comment-changed",
    `the BDK ${kind} ${carrier} of ${ref} changed on the tracker since the run last read it`,
    `The tracker wins: run bdk tracker fetch ${ref} --run ${run}, which rebuilds the run from it and keeps the replaced files under replaced/; then publish again.`,
  );
}

function withComment(comments: readonly Comment[], written: Comment): Comment[] {
  const at = comments.findIndex((each) => each.url === written.url);
  return at === -1
    ? [...comments, written]
    : comments.map((each, i) => (i === at ? written : each));
}

function commentWrites(remote: Issue, list: readonly Draft[]): Write[] {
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

/**
 * Writes each document whose artifact is missing or differs: one REST call each, an edit adding a
 * version to the artifact. Returns the artifacts GitHub holds after and the kinds written.
 */
function writeArtifacts(
  github: GitHub,
  ref: IssueRef,
  current: readonly Artifact[],
  list: readonly Draft[],
): { readonly artifacts: Artifact[]; readonly written: Set<Document> } {
  let artifacts = [...current];
  const written = new Set<Document>();
  for (const draft of list) {
    const existing = findPublication(artifacts, draft.kind);
    if (existing !== undefined && canonical(existing.body) === canonical(draft.body)) continue;
    let answer: unknown;
    try {
      answer =
        existing === undefined
          ? github.rest("POST", artifactsPath(ref), newArtifact(draft.kind, draft.body))
          : github.rest("PATCH", artifactPath(ref, existing.number), { body: draft.body });
    } catch (error) {
      if (!(error instanceof CliError) || error.code !== "env/tracker-failed") throw error;
      throw new CliError(
        error.code,
        `${error.message} (writing the BDK ${draft.kind} artifact)`,
        "Issue artifacts are a GitHub preview: when this repository has none, set tracker.publish to comments (bdk config set tracker.publish comments); otherwise check gh auth status.",
      );
    }
    const artifact = parseArtifact(answer);
    artifacts =
      existing === undefined
        ? [...artifacts, artifact]
        : artifacts.map((each) => (each.number === artifact.number ? artifact : each));
    written.add(draft.kind);
  }
  return { artifacts, written };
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

  const ref = refOf(local.ref, github.repo);
  const carrier: Carrier = github.publish === "artifacts" ? "artifact" : "comment";
  const asComments = carrier === "comment" ? list : [];
  for (const draft of asComments)
    if (draft.body.length > COMMENT_LIMIT) throw tooLong(draft.kind, draft.body);

  // The GraphQL read only for what goes through the mutation: comments, the state, the parent.
  const needsIssue = asComments.length > 0 || comment !== undefined || input.state !== undefined;
  let remote: Issue = needsIssue ? readIssue(github, ref).issue : local;
  for (const draft of asComments)
    checkBase(local.comments, remote.comments, draft.kind, carrier, remote.ref, input.run);

  let artifacts: readonly Artifact[] = local.artifacts;
  let artifactsWritten = new Set<Document>();
  if (carrier === "artifact" && list.length > 0) {
    const now = readArtifacts(github, ref);
    for (const draft of list)
      checkBase(local.artifacts, now, draft.kind, carrier, remote.ref, input.run);
    ({ artifacts, written: artifactsWritten } = writeArtifacts(github, ref, now, list));
    remote = { ...remote, artifacts };
    // Recorded before the mutation: a failed mutation must not make the next sync see its own
    // artifacts as edited by someone else.
    writeMeta(deps.files, github.root, paths, remote);
  }

  const state = input.state ?? remote.state;
  const writes: Write[] = commentWrites(remote, asComments);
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
      if (write.operation === "addComment" && write.alias !== "comment")
        comments = withComment(comments, addedComment(data, write.alias));
      if (write.operation === "updateIssueComment")
        comments = withComment(comments, updatedComment(data, write.alias));
    }
    if (comment !== undefined) {
      const added = addedComment(data, "comment");
      comments = withComment(comments, added);
      commentUrl = added.url;
    }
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
  const written: Issue = { ...remote, state, parent, comments, artifacts };
  writeMeta(deps.files, github.root, paths, written);

  const published = list.map((draft) => {
    const where =
      carrier === "artifact"
        ? findPublication(artifacts, draft.kind)
        : findPublication(comments, draft.kind);
    const url = where?.url ?? "";
    const record =
      draft.kind === "review"
        ? null
        : recordPublished(deps.files, github.root, input.run, draft.kind, {
            comment: url,
            ...(draft.scopeLog === undefined ? {} : { scopeLog: draft.scopeLog }),
            input: inputOf(deps.files, github.root, input.run, draft.kind),
          });
    const edited =
      carrier === "artifact"
        ? artifactsWritten.has(draft.kind)
        : writes.some((write) => write.alias === draft.kind);
    return { kind: draft.kind, carrier, url, written: edited, record };
  });
  return {
    ...summarize(written, paths, github.calls()),
    written: { comment: commentUrl, state: stateChanged, parentClosed, published },
  };
}
