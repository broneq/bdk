// `bdk arch render` (ADR-0028): exit 1 with nothing written when the module map is invalid.

import type { Command } from "../../shared/cli/index.ts";
import { renderRender } from "../render/render.ts";
import type { ArchDeps } from "../use-cases/deps.ts";
import { renderArch } from "../use-cases/render.ts";

export function renderCommand(deps: ArchDeps): Command {
  return {
    verb: "render",
    summary:
      "Write the C4 diagrams (context, containers, modules) the module map generates into the architecture doc",
    exits: [{ code: 1, when: "the module map is invalid; nothing is written" }],
    run() {
      const result = renderArch(deps);
      return {
        data: result,
        text: renderRender(result),
        ...(result.ok ? {} : { exit: 1 as const }),
      };
    },
  };
}
