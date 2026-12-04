// The `git` command group: review scope, reviewer groups and the comments a range adds (`docs/bdk/concepts/run-state.md`).

import type { Group } from "../shared/cli/index.ts";
import { commentsCommand } from "./commands/comments.ts";
import { groupsCommand } from "./commands/groups.ts";
import { scopeCommand } from "./commands/scope.ts";
import type { GitDeps } from "./use-cases/deps.ts";

export type { GitDeps } from "./use-cases/deps.ts";

export function gitGroup(deps: GitDeps): Group {
  return {
    name: "git",
    summary: "Review scope, reviewer groups and new comments of a branch",
    commands: [scopeCommand(deps), groupsCommand(deps), commentsCommand(deps)],
  };
}
