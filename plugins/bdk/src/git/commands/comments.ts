// `bdk git comments <range>` (`docs/bdk/concepts/run-state.md`).

import type { Command } from "../../shared/cli/index.ts";
import { renderComments } from "../render/comments.ts";
import type { GitDeps } from "../use-cases/deps.ts";
import { commentsOf } from "../use-cases/comments.ts";

export function commentsCommand(deps: GitDeps): Command {
  return {
    verb: "comments",
    summary: "The comments a range adds to source files, per language",
    arguments: [
      {
        name: "range",
        description: "<from>..<to>, such as the range of a round's groups.json",
        required: true,
      },
    ],
    run({ args }) {
      const result = commentsOf(deps, String(args.range));
      return { data: result, text: renderComments(result) };
    },
  };
}
