// `bdk plan check <dir> [--issue <file>]` (`docs/bdk/concepts/stages.md`): exit 1 with the same
// result when the plan has a problem.

import type { Command } from "../../shared/cli/index.ts";
import { renderCheck } from "../render/check.ts";
import { check } from "../use-cases/check.ts";
import type { PlanDeps } from "../use-cases/check.ts";

export function checkCommand(deps: PlanDeps): Command {
  return {
    verb: "check",
    summary:
      "Check plan parts against the part limits and the issue's scenarios or AC ids, find depends-on cycles and compute waves",
    arguments: [
      {
        name: "dir",
        description: "The plan/parts directory of a Change",
        required: true,
      },
    ],
    flags: {
      issue: {
        type: "string",
        description:
          "The Change's issue.md; also check that the parts name each of its acceptance scenarios, or without scenarios each AC id, exactly once",
      },
    },
    exits: [{ code: 1, when: "the plan has a problem; the result names it" }],
    run({ args, flags }) {
      const issue = typeof flags.issue === "string" ? flags.issue : undefined;
      const result = check(deps, String(args.dir), issue);
      return {
        data: result,
        text: renderCheck(result),
        ...(result.ok ? {} : { exit: 1 as const }),
      };
    },
  };
}
