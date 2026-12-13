// `bdk report html <change> [--stage plan|design|review]` (#551, #562): writes the summary page
// of a stage of a Change and prints its path.

import type { Command } from "../../shared/cli/index.ts";
import { CliError } from "../../shared/cli/index.ts";
import { renderHtml } from "../render/html.ts";
import { html, STAGES } from "../use-cases/html.ts";
import type { ReportDeps, Stage } from "../use-cases/html.ts";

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
          "The stage to summarise: plan (the default) writes plan/summary.html from the parts, the overview, the checklist and the last plan report; design writes design/summary.html from issue.md, the scope log, the split and the last design report; review writes review/summary.html from the review rounds, review/result.md and the checklist",
      },
    },
    run({ args, flags }) {
      const stage = String(flags.stage ?? "plan");
      if (!STAGES.some((each) => each === stage)) {
        throw new CliError(
          "usage/invalid-argument",
          `--stage must be ${STAGES.join(", ")}, not ${stage}`,
          "Run bdk report html --help.",
        );
      }
      const result = html(deps, String(args.change), stage as Stage);
      return { data: result, text: renderHtml(result) };
    },
  };
}
