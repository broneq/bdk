// `bdk tracker sync --run <id> [--publish design|plan|review] [--comment-file <file>] [--state open|closed]`.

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
      "Write a stage boundary to the change's issue: the BDK design, plan and review (comments, or issue artifacts with tracker.publish: artifacts), a comment and the state; never the body",
    flags: {
      run: RUN,
      publish: {
        type: "string",
        description:
          "design: publish issue.md as the BDK design; plan: the BDK plan (plan/overview.md, checklist.md and the plan parts) and, with it, the design; review: the BDK review (review/result.md) and, with it, the design. Each is a comment, or an issue artifact with tracker.publish: artifacts, edited in place once it exists; the design and the plan are recorded in design/published.md or plan/published.md",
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
      if (
        publish !== undefined &&
        publish !== "design" &&
        publish !== "plan" &&
        publish !== "review"
      ) {
        throw new CliError(
          "usage/invalid-argument",
          `--publish must be design, plan or review, not ${publish}`,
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
