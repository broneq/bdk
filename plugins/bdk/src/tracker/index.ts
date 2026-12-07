// The `tracker` command group (`docs/bdk/concepts/tracker-specs.md`): reads and writes the
// change's issue on GitHub with batched calls, and keeps its local copy in `.bdk/runs/<id>/`.
// Other trackers are used as `tracker.instructions` say, without this group (ADR-0028).

import type { Group } from "../shared/cli/index.ts";
import { checkCommand } from "./commands/check.ts";
import { createCommand } from "./commands/create.ts";
import { fetchCommand } from "./commands/fetch.ts";
import { splitCommand } from "./commands/split.ts";
import { statesCommand } from "./commands/states.ts";
import { syncCommand } from "./commands/sync.ts";
import type { TrackerDeps } from "./use-cases/github.ts";

export type { TrackerDeps } from "./use-cases/github.ts";
export { states } from "./use-cases/states.ts";

export function trackerGroup(deps: TrackerDeps): Group {
  return {
    name: "tracker",
    summary: "Read and write the change's issue on GitHub with few calls",
    commands: [
      createCommand(deps),
      fetchCommand(deps),
      syncCommand(deps),
      splitCommand(deps),
      statesCommand(deps),
      checkCommand(deps),
    ],
  };
}
