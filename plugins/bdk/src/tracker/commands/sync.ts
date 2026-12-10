// `bdk tracker sync --run <id> [--publish design|plan] [--comment-file <file>] [--state open|closed]`.

import { CliError } from "../../shared/cli/index.ts";
import type { Command } from "../../shared/cli/index.ts";
import { renderSync } from "../render/sync.ts";
import type { TrackerDeps } from "../use-cases/github.ts";
import { sync } from "../use-cases/sync.ts";
import { RUN, text } from "./flags.ts";

export function syncCommand(deps: TrackerDeps): Command {
  return {
    verb: "sync",
    summary:
      "Write a stage boundary to the change's issue: the BDK design and plan comments, a comment and the state, in one read and one write; never the body",
    flags: {
      run: RUN,
      publish: {
        type: "string",
        description:
          "design: publish issue.md as the BDK design comment; plan: the BDK plan comment (plan/overview.md, checklist.md and the plan parts) and, with it, the design comment. Each is edited in place once it exists, and recorded in design/published.md or plan/published.md",
      },
      "comment-file": {
        type: "string",
        description: "The file holding a comment to add, such as the summary of a close",
      },
      state: {
        type: "string",
        description:
          "open or closed; closing the last open sub-issue of a parent closes the parent too",
      },
    },
    run(input) {
      const state = text(input, "state", "sync");
      if (state !== undefined && state !== "open" && state !== "closed") {
        throw new CliError(
          "usage/invalid-argument",
          `--state must be open or closed, not ${state}`,
          "Run bdk tracker sync --help for its flags.",
        );
      }
      const publish = text(input, "publish", "sync");
      if (publish !== undefined && publish !== "design" && publish !== "plan") {
        throw new CliError(
          "usage/invalid-argument",
          `--publish must be design or plan, not ${publish}`,
          "Run bdk tracker sync --help for its flags.",
        );
      }
      const result = sync(deps, {
        run: text(input, "run", "sync", true),
        commentFile: text(input, "comment-file", "sync"),
        state,
        publish,
      });
      return { data: result, text: renderSync(result) };
    },
  };
}
