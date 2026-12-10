// The `run` command group (`docs/bdk/concepts/run-state.md`): renders the state of a Change from
// its run directory under `.bdk/runs/`, the input hashes its reports and publication records hold, and the
// state of its rules checklist. It reads; the stage skills write.

import type { Group } from "../shared/cli/index.ts";
import { checklistCommand } from "./commands/checklist.ts";
import { inputsCommand } from "./commands/inputs.ts";
import { statusCommand } from "./commands/status.ts";
import type { RunDeps } from "./use-cases/status.ts";

export type { RunDeps } from "./use-cases/status.ts";

export function runGroup(deps: RunDeps): Group {
  return {
    name: "run",
    summary: "State of a Change from its run files",
    commands: [statusCommand(deps), inputsCommand(deps), checklistCommand(deps)],
  };
}
export { hashOf, inputOf, publishedPath, recordPublished } from "./use-cases/published.ts";
export type { Input, InputKind } from "./use-cases/published.ts";
