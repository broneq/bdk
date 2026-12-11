// `bdk tracker fetch`: one query reads the change's issue into `issue.json`, and one REST call its
// artifacts when `tracker.publish` is `artifacts` (ADR-0045); the first fetch of a run also saves
// the issue word for word as the Change's source. When the issue holds a `BDK design` or
// `BDK plan` artifact or comment that the run files lack or differ from, the tracker wins
// (ADR-0041): the run is rebuilt from it, an artifact before a comment, each replaced file kept
// under `replaced/`, and the publication record written, so the reports judged against the
// replaced files turn stale (ADR-0031).

import { join } from "node:path";

import { hashOf, inputOf, publishedPath, recordPublished } from "../../run/index.ts";
import type { Input } from "../../run/index.ts";
import type { Issue } from "../domain/github.ts";
import { canonical, findPublication, parsePublication } from "../domain/publication.ts";
import type { Publication } from "../domain/publication.ts";
import { sourceText } from "../domain/source.ts";
import type { FetchResult, Rebuilt } from "../schema/fetch.ts";
import { runPaths, sourcePath, writeMeta, writeSource } from "../store/local.ts";
import { readPlanFiles, readRunFile, replaceRunFile } from "../store/publication.ts";
import { connect, refOf } from "./github.ts";
import type { TrackerDeps } from "./github.ts";
import { readArtifacts, readIssue } from "./read.ts";
import { summarize } from "./summary.ts";

interface Context {
  readonly deps: TrackerDeps;
  readonly root: string;
  readonly run: string;
  readonly replaced: string[];
}

/** Where a publication lives on the issue: its artifact, else its comment. */
function publicationOf(issue: Issue, kind: Publication): { url: string; body: string } | undefined {
  return findPublication(issue.artifacts, kind) ?? findPublication(issue.comments, kind);
}

function record(
  ctx: Context,
  kind: Publication,
  comment: { readonly url: string },
  input: Input,
  scopeLog?: string,
): void {
  recordPublished(ctx.deps.files, ctx.root, ctx.run, kind, {
    comment: comment.url,
    ...(scopeLog === undefined ? {} : { scopeLog }),
    input,
  });
}

function hasRecord(ctx: Context, kind: Publication): boolean {
  return readRunFile(ctx.deps.files, ctx.root, ctx.run, publishedPath(kind)) !== undefined;
}

function replace(ctx: Context, path: string, text: string | undefined): void {
  const kept = replaceRunFile(ctx.deps.files, ctx.root, ctx.run, path, text);
  if (kept !== undefined) ctx.replaced.push(kept);
}

/** `issue.md` from the `BDK design`; without one, the body for a run that has none. */
function rebuildDesign(ctx: Context, issue: Issue): Rebuilt {
  const comment = publicationOf(issue, "design");
  const local = readRunFile(ctx.deps.files, ctx.root, ctx.run, "issue.md");
  if (comment === undefined) {
    // A run that started already keeps its issue.md: it is the run's own until published.
    if (local === undefined)
      ctx.deps.files.writeText(join(ctx.root, runPaths(ctx.run).body), issue.body);
    return "none";
  }
  const parsed = parsePublication(comment.body);
  if (typeof parsed === "string" || parsed.kind !== "design")
    return `unreadable: ${typeof parsed === "string" ? parsed : "not a design"}`;
  const same = local !== undefined && canonical(local) === parsed.spec;
  if (same && hasRecord(ctx, "design")) return "current";
  if (!same) replace(ctx, "issue.md", parsed.spec);
  record(
    ctx,
    "design",
    comment,
    inputOf(ctx.deps.files, ctx.root, ctx.run, "design"),
    parsed.scopeLog,
  );
  return same ? "current" : "rebuilt";
}

/** The plan overview, `checklist.md` and the plan parts from the `BDK plan`. */
function rebuildPlan(ctx: Context, issue: Issue): Rebuilt {
  const comment = publicationOf(issue, "plan");
  if (comment === undefined) return "none";
  const parsed = parsePublication(comment.body);
  if (typeof parsed === "string" || parsed.kind !== "plan")
    return `unreadable: ${typeof parsed === "string" ? parsed : "not a plan"}`;
  const local = new Map(
    readPlanFiles(ctx.deps.files, ctx.root, ctx.run).map((file) => [file.path, file.text]),
  );
  const published = new Map(parsed.files.map((file) => [file.path, file.text]));
  const differs = (path: string): boolean => {
    const mine = local.get(path);
    const theirs = published.get(path);
    if (mine === undefined || theirs === undefined) return mine !== theirs;
    return hashOf(path, mine) !== hashOf(path, theirs);
  };
  const paths = [...new Set([...local.keys(), ...published.keys()])].filter(differs).sort();
  if (paths.length === 0 && hasRecord(ctx, "plan")) return "current";
  for (const path of paths) replace(ctx, path, published.get(path));
  const now = inputOf(ctx.deps.files, ctx.root, ctx.run, "plan");
  // The plan stays judged against the issue.md it was published with: a newer design makes it stale.
  const input = now["issue.md"] === undefined ? now : { ...now, "issue.md": parsed.issue };
  record(ctx, "plan", comment, input);
  return paths.length === 0 ? "current" : "rebuilt";
}

export function fetch(deps: TrackerDeps, input: { ref: string; run: string }): FetchResult {
  const paths = runPaths(input.run);
  const github = connect(deps);
  const ref = refOf(input.ref, github.repo);
  const { issue: read } = readIssue(github, ref);
  const issue: Issue =
    github.publish === "artifacts" ? { ...read, artifacts: readArtifacts(github, ref) } : read;
  writeMeta(deps.files, github.root, paths, issue);
  const source = sourcePath(input.run);
  const written = writeSource(deps.files, github.root, source, sourceText(issue));
  const ctx: Context = { deps, root: github.root, run: input.run, replaced: [] };
  const design = rebuildDesign(ctx, issue);
  const plan = rebuildPlan(ctx, issue);
  return {
    ...summarize(issue, paths, github.calls()),
    source: { path: source, written },
    rebuilt: { design, plan, replaced: ctx.replaced },
  };
}
