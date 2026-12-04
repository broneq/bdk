// The `arch` command group (ADR-0028, "C4 architecture docs"): generates the C4 diagrams of the
// architecture doc from its module map and checks the map against the tree.

import type { Group } from "../shared/cli/index.ts";
import { checkCommand } from "./commands/check.ts";
import { renderCommand } from "./commands/render.ts";
import type { ArchDeps } from "./use-cases/deps.ts";

export type { ArchDeps } from "./use-cases/deps.ts";
export { moduleNames } from "./use-cases/modules.ts";

export function archGroup(deps: ArchDeps): Group {
  return {
    name: "arch",
    summary: "Render and check the C4 architecture doc and its module map",
    commands: [renderCommand(deps), checkCommand(deps)],
  };
}
