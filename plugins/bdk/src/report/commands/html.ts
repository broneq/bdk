// `bdk report html <change> [--stage plan]` (#551): writes the summary page of a stage of a
// Change and prints its path.

import type { Command } from "../../shared/cli/index.ts";
import { CliError } from "../../shared/cli/index.ts";
import { renderHtml } from "../render/html.ts";
import { html } from "../use-cases/html.ts";
import type { ReportDeps } from "../use-cases/html.ts";

/** The stages with a summary page. */
const STAGES = ["plan"] as const;

export function htmlCommand(deps: ReportDeps): Command {
  return {
    verb: "html",
    summary:
      "Write the summary page of a stage of a Change, one offline HTML file under its run directory, and print its path",
    arguments: [
      { name: "change", description: "The Change, a directory of .bdk/runs/", required: true },
    ],
    flags: {
      stage: {
        type: "string",
        description:
          "The stage to summarise: plan (the default) writes plan/summary.html from the parts, the overview, the checklist and the last plan report",
      },
    },
    run({ args, flags }) {
      const stage = flags.stage ?? "plan";
      if (!STAGES.some((each) => each === stage)) {
        throw new CliError(
          "usage/invalid-argument",
          `--stage must be ${STAGES.join(" or ")}, not ${String(stage)}`,
          "Only the plan stage has a summary page so far.",
        );
      }
      const result = html(deps, String(args.change));
      return { data: result, text: renderHtml(result) };
    },
  };
}
