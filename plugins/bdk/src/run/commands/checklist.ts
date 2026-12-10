// `bdk run checklist <change> [--closed]`: the state of a Change's rules checklist.

import type { Command } from "../../shared/cli/index.ts";
import { renderChecklist } from "../render/checklist.ts";
import { checklist } from "../use-cases/checklist.ts";
import type { RunDeps } from "../use-cases/status.ts";

export function checklistCommand(deps: RunDeps): Command {
  return {
    verb: "checklist",
    summary:
      "Check the format of a Change's checklist.md against its plan parts, and list the items no status or review decision closed",
    arguments: [
      { name: "change", description: "The Change, a directory of .bdk/runs/", required: true },
    ],
    flags: {
      closed: {
        type: "boolean",
        description: "Also answer no when an item is open or a violation without a decision",
      },
    },
    exits: [
      {
        code: 1,
        when: "the checklist breaks its format; with --closed also when an item is not closed",
      },
    ],
    run({ args, flags }) {
      const result = checklist(deps, String(args.change));
      const no =
        result.problems.length > 0 || (flags.closed === true && result.unclosed.length > 0);
      return { data: result, text: renderChecklist(result), ...(no ? { exit: 1 as const } : {}) };
    },
  };
}
