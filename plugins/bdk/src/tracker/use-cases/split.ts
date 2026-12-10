// `bdk tracker split`: creates the sub-issues of the change's issue with their blocked-by
// relations in one read and at most two batched mutations, and records them in the local copy
// (ADR-0028, "Large changes split into sub-issues").

import { CliError } from "../../shared/cli/index.ts";
import { batch, createdIssue } from "../domain/github.ts";
import type { SubIssue, Write } from "../domain/github.ts";
import { formatRef } from "../domain/ref.ts";
import { missingRelations, missingSubs, splitProblems } from "../domain/split.ts";
import type { SplitResult } from "../schema/split.ts";
import { readSplit } from "../store/split.ts";
import { readMeta, runPaths, writeMeta } from "../store/local.ts";
import { connect, refOf } from "./github.ts";
import type { TrackerDeps } from "./github.ts";
import { readIssue } from "./read.ts";
import { summarize } from "./summary.ts";

export function split(deps: TrackerDeps, input: { run: string; file: string }): SplitResult {
  const paths = runPaths(input.run);
  const subs = readSplit(deps.files, deps.cwd, input.file);
  const problems = splitProblems(subs);
  if (problems.length > 0) {
    throw new CliError(
      "usage/invalid-split",
      `${input.file}: ${problems.join("; ")}`,
      "Fix the split file and run the command again.",
    );
  }
  const github = connect(deps);
  const local = readMeta(deps.files, github.root, paths);
  const { issue: parent, repositoryId } = readIssue(github, refOf(local.ref, github.repo));

  const byTitle = new Map(parent.subIssues.map((sub) => [sub.title, sub]));
  const missing = missingSubs(subs, parent.subIssues);
  const made = new Map<string, SubIssue>();
  if (missing.length > 0) {
    const writes: Write[] = missing.map((sub, i) => ({
      alias: `c${String(i)}`,
      operation: "createIssue",
      input: { repositoryId, title: sub.title, body: sub.body, parentIssueId: parent.id },
    }));
    const { query, variables } = batch(writes);
    const data = github.graphql(query, variables);
    missing.forEach((sub, i) => {
      const issue = createdIssue(data, `c${String(i)}`);
      const { number, ...rest } = issue;
      made.set(sub.key, { ...rest, ref: formatRef({ ...github.repo, number }), blockedBy: [] });
    });
  }

  const subOf = (key: string): SubIssue => {
    const sub = made.get(key) ?? byTitle.get(subs.find((s) => s.key === key)?.title ?? "");
    if (sub === undefined) throw new Error(`no sub-issue for ${key}`);
    return sub;
  };
  const refs = new Map(subs.map((sub) => [sub.key, subOf(sub.key).ref]));
  const relations = missingRelations(subs, refs, parent.subIssues);
  if (relations.length > 0) {
    const writes: Write[] = relations.map(({ blocked, blocker }, i) => ({
      alias: `b${String(i)}`,
      operation: "addBlockedBy",
      input: { issueId: subOf(blocked).id, blockingIssueId: subOf(blocker).id },
    }));
    const { query, variables } = batch(writes);
    github.graphql(query, variables);
  }

  const added = new Map<string, string[]>();
  for (const { blocked, blocker } of relations) {
    const ref = subOf(blocked).ref;
    added.set(ref, [...(added.get(ref) ?? []), subOf(blocker).ref]);
  }
  const subIssues: SubIssue[] = [...parent.subIssues, ...made.values()].map((sub) => ({
    ...sub,
    blockedBy: [...sub.blockedBy, ...(added.get(sub.ref) ?? [])],
  }));
  // The comments stay the base a later publication compares the tracker's against.
  const recorded = { ...parent, comments: local.comments, subIssues };
  writeMeta(deps.files, github.root, paths, recorded);
  return {
    ...summarize(recorded, paths, github.calls()),
    split: subs.map((sub) => ({
      key: sub.key,
      ref: subOf(sub.key).ref,
      url: subOf(sub.key).url,
      created: made.has(sub.key),
      design: sub.design,
    })),
    relationsAdded: relations.map(({ blocked, blocker }) => ({
      blocked: subOf(blocked).ref,
      blocker: subOf(blocker).ref,
    })),
  };
}
