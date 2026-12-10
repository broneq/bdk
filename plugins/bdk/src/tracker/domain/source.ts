// The source of a Change (`docs/bdk/concepts/tracker-specs.md`): the issue as the tracker held it
// when the Change started, word for word, so every later stage can check the acceptance criteria
// against what was asked.

import type { Issue } from "./github.ts";

/** A text without its trailing line breaks: the file's own blank lines separate the sections. */
function trimEnd(text: string): string {
  return text.replace(/\n+$/, "");
}

/** `source/issue.md`: the title, URL, state, body and every comment, exactly as fetched. */
export function sourceText(issue: Issue): string {
  const comments =
    issue.comments.length === 0
      ? ["None."]
      : issue.comments.flatMap((comment) => [
          `### ${comment.author ?? "ghost"}, ${comment.createdAt}`,
          "",
          trimEnd(comment.body),
          "",
        ]);
  const lines = [
    `# Issue ${issue.ref}: ${issue.title}`,
    "",
    `URL: ${issue.url}`,
    `State: ${issue.state}`,
    "",
    "## Body",
    "",
    trimEnd(issue.body),
    "",
    "## Comments",
    "",
    ...comments,
  ];
  return `${lines.join("\n").replace(/\n+$/, "")}\n`;
}
