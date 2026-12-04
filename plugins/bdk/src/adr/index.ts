// The `adr` command group (ADR-0028): the index, the check, the derived status of a project's
// architecture decision records and the records that bind a set of paths. `/bdk:adr` writes them.

import type { Group } from "../shared/cli/index.ts";
import { checkCommand } from "./commands/check.ts";
import { forCommand } from "./commands/for.ts";
import { indexCommand } from "./commands/index.ts";
import { statusCommand } from "./commands/status.ts";
import type { AdrDeps } from "./use-cases/deps.ts";

export type { AdrDeps } from "./use-cases/deps.ts";

export function adrGroup(deps: AdrDeps): Group {
  return {
    name: "adr",
    summary: "Index, check and update the status of the project's ADRs",
    commands: [indexCommand(deps), checkCommand(deps), statusCommand(deps), forCommand(deps)],
  };
}
