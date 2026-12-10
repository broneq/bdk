// The `run` command group (`docs/bdk/concepts/run-state.md`): renders the state of a Change from
// its run directory under `.bdk/runs/`, and the input hashes its reports and gates record. It
// reads; the stage skills write.

import type { Group } from "../shared/cli/index.ts";
import { inputsCommand } from "./commands/inputs.ts";
import { statusCommand } from "./commands/status.ts";
import type { RunDeps } from "./use-cases/status.ts";

export type { RunDeps } from "./use-cases/status.ts";

export function runGroup(deps: RunDeps): Group {
  return {
    name: "run",
    summary: "State of a Change from its run files",
    commands: [statusCommand(deps), inputsCommand(deps)],
  };
}
