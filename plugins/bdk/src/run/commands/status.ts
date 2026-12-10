// `bdk run status [<change>]`: the open stage of one Change, from its run files.

import type { Command } from "../../shared/cli/index.ts";
import { renderStatus } from "../render/status.ts";
import { status } from "../use-cases/status.ts";
import type { RunDeps } from "../use-cases/status.ts";

export function statusCommand(deps: RunDeps): Command {
  return {
    verb: "status",
    summary:
      "Render the open stage of a Change, its stale reports and publication records and its parts, derived from its run directory",
    arguments: [
      {
        name: "change",
        description:
          "The Change, a directory of .bdk/runs/; without it, the only one holding an issue.md",
      },
    ],
    run({ args }) {
      const result = status(deps, typeof args.change === "string" ? args.change : undefined);
      return { data: result, text: renderStatus(result) };
    },
  };
}
