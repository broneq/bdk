// The `adr` command group (ADR-0028): the index, the check, the acceptance or rejection at the
// design's publication and the derived status of a project's architecture decision records, and the records
// that bind a set of paths. `/bdk:adr` writes them.

import type { Group } from "../shared/cli/index.ts";
import { acceptCommand } from "./commands/accept.ts";
import { checkCommand } from "./commands/check.ts";
import { forCommand } from "./commands/for.ts";
import { indexCommand } from "./commands/index.ts";
import { rejectCommand } from "./commands/reject.ts";
import { statusCommand } from "./commands/status.ts";
import type { AdrDeps } from "./use-cases/deps.ts";

export type { AdrDeps } from "./use-cases/deps.ts";

export function adrGroup(deps: AdrDeps): Group {
  return {
    name: "adr",
    summary: "Index, check, accept or reject and update the status of the project's ADRs",
    commands: [
      indexCommand(deps),
      checkCommand(deps),
      acceptCommand(deps),
      rejectCommand(deps),
      statusCommand(deps),
      forCommand(deps),
    ],
  };
}
