// `bdk run status [--change <change>]`: the run of `run.json`, or one Change alone.

import type { Command } from "../../shared/cli/index.ts";
import { renderStatus } from "../render/status.ts";
import { status } from "../use-cases/status.ts";
import type { RunDeps } from "../use-cases/status.ts";

export function statusCommand(deps: RunDeps): Command {
  return {
    verb: "status",
    summary: "Render the run, the parts of the current Change and the open stage of each Change",
    flags: {
      change: {
        type: "string",
        description:
          "Read this Change of .bdk/runs/ alone, without run.json: its open stage, stale files and parts",
      },
    },
    run({ flags }) {
      const result = status(deps, typeof flags.change === "string" ? flags.change : undefined);
      return { data: result, text: renderStatus(result) };
    },
  };
}
