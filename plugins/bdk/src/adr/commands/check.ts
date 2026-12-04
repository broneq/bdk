// `bdk adr check` (ADR-0028), planned by `bdk check prepare` as the built-in lint item `bdk-adr`.

import type { Command } from "../../shared/cli/index.ts";
import { renderCheck } from "../render/check.ts";
import { checkProject } from "../use-cases/check.ts";
import type { AdrDeps } from "../use-cases/deps.ts";

export function checkCommand(deps: AdrDeps): Command {
  return {
    verb: "check",
    summary:
      "Check the ADRs: frontmatter, layout, numbering, a stale index, supersession, implemented-by and module directories",
    exits: [{ code: 1, when: "the ADRs have a problem; the result names each" }],
    run() {
      const result = checkProject(deps);
      return {
        data: result,
        text: renderCheck(result),
        ...(result.ok ? {} : { exit: 1 as const }),
      };
    },
  };
}
