// The `check` command group (ADR-0011): resolves the project's configured checks into
// lines the agent runs itself, and records their result in the Change's run directory.

import type { Group } from "../shared/cli/index.ts";
import { prepareCommand } from "./commands/prepare.ts";
import { recordCommand } from "./commands/record.ts";
import type { CheckDeps } from "./use-cases/deps.ts";

export type { CheckDeps } from "./use-cases/deps.ts";

export function checkGroup(deps: CheckDeps): Group {
  return {
    name: "check",
    summary:
      "Prepare the project's test, lint and build commands as lines to run and record their result",
    commands: [prepareCommand(deps), recordCommand(deps)],
  };
}
