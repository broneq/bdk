// `bdk tracker states --issue <ref> [--issue <ref>...]`.

import type { Command } from "../../shared/cli/index.ts";
import { renderStates } from "../render/states.ts";
import type { TrackerDeps } from "../use-cases/github.ts";
import { states } from "../use-cases/states.ts";

export function statesCommand(deps: TrackerDeps): Command {
  return {
    verb: "states",
    summary: "The state of several issues, in one call",
    flags: {
      issue: {
        type: "string",
        multiple: true,
        description: "An issue reference; repeat for each issue",
      },
    },
    run(input) {
      const issues = input.flags.issue;
      const result = states(deps, { issues: Array.isArray(issues) ? issues : [] });
      return { data: result, text: renderStates(result) };
    },
  };
}
