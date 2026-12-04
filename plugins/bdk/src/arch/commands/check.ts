// `bdk arch check` (ADR-0028): exit 1 with the same result when the doc or the tree breaks the map.

import type { Command } from "../../shared/cli/index.ts";
import { renderCheck } from "../render/check.ts";
import { checkArch } from "../use-cases/check.ts";
import type { ArchDeps } from "../use-cases/deps.ts";

export function checkCommand(deps: ArchDeps): Command {
  return {
    verb: "check",
    summary:
      "Check the module map: every module path exists, every source directory belongs to a module, the diagrams match",
    exits: [{ code: 1, when: "the map is invalid, or the tree or the diagrams do not match it" }],
    run() {
      const result = checkArch(deps);
      return {
        data: result,
        text: renderCheck(result),
        ...(result.ok ? {} : { exit: 1 as const }),
      };
    },
  };
}
