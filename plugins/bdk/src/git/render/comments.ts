// Text of `bdk git comments`: each new comment under its place, as a model reads a Bash result.

import type { CommentsResult } from "../schema/comments.ts";

export function renderComments(result: CommentsResult): string {
  const files = new Set(result.comments.map((comment) => comment.file)).size;
  const [from = "", to = ""] = result.range.split("..");
  const lines = [
    `${String(result.comments.length)} new comments in ${String(files)} files, range ${from.slice(0, 7)}..${to.slice(0, 7)}`,
  ];
  for (const comment of result.comments) {
    const at =
      comment.endLine === comment.line ? `${comment.line}` : `${comment.line}-${comment.endLine}`;
    const facts = [comment.language];
    if (comment.doc) facts.push("doc");
    if (comment.trailing) facts.push("trailing");
    lines.push("", `${comment.file}:${at} (${facts.join(", ")})`);
    lines.push(...comment.text.split("\n").map((line) => `  ${line}`));
  }
  if (result.skipped.length > 0) {
    lines.push("", `skipped, no comment syntax known (${String(result.skipped.length)}):`);
    lines.push(...result.skipped.map((path) => `  ${path}`));
  }
  return `${lines.join("\n")}\n`;
}
