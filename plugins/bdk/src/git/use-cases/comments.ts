// `bdk git comments`: the comments a range adds, per language (`docs/bdk/concepts/run-state.md`).

import { CliError } from "../../shared/cli/index.ts";
import { GitError } from "../../shared/git/index.ts";
import { addedLines, newComments, syntaxOf } from "../domain/comments.ts";
import { numstat } from "../domain/range.ts";
import type { CommentsResult } from "../schema/comments.ts";
import type { GitDeps } from "./deps.ts";

const DIFF = ["--no-ext-diff", "--no-relative", "--no-renames"];

export function commentsOf(deps: GitDeps, range: string): CommentsResult {
  const run = (args: readonly string[]): string => deps.git(deps.cwd, args);
  const match = /^([^.\s-][^\s]*?)\.\.([^.\s][^\s]*)$/.exec(range);
  if (match === null) {
    throw new CliError(
      "usage/invalid-argument",
      `range ${range} is not <from>..<to>`,
      "pass the range of the round, the range field of its groups.json",
    );
  }
  const [from, to] = [match[1] ?? "", match[2] ?? ""].map((ref) => {
    try {
      return run(["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]).trim();
    } catch (error) {
      if (!(error instanceof GitError)) throw error;
      throw new CliError(
        "usage/invalid-argument",
        `${ref} names no commit`,
        "pass the range of the round, the range field of its groups.json",
      );
    }
  }) as [string, string];

  const changed = numstat(run(["diff", "--numstat", "-z", "--diff-filter=d", ...DIFF, from, to]));
  const comments: CommentsResult["comments"] = [];
  const skipped: string[] = [];
  for (const file of changed.text) {
    const syntax = syntaxOf(file);
    if (syntax === undefined) {
      skipped.push(file);
      continue;
    }
    const added = addedLines(
      run(["diff", "--unified=0", "--no-color", ...DIFF, from, to, "--", file]),
    );
    if (added.size === 0) continue;
    const source = run(["show", `${to}:${file}`]);
    for (const comment of newComments(source, syntax, added)) {
      comments.push({ file, language: syntax.language, ...comment });
    }
  }
  return { range: `${from}..${to}`, comments, skipped };
}
