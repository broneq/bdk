// `bdk adr index` (ADR-0028).

import type { Command } from "../../shared/cli/index.ts";
import { renderIndexResult } from "../render/index.ts";
import type { AdrDeps } from "../use-cases/deps.ts";
import { writeIndex } from "../use-cases/index.ts";

export function indexCommand(deps: AdrDeps): Command {
  return {
    verb: "index",
    summary: "Write the ADR index (docs.adr.index) from the frontmatter of the records",
    exits: [
      { code: 1, when: "a record is unreadable and left out of the index; the result names it" },
    ],
    run() {
      const result = writeIndex(deps);
      return {
        data: result,
        text: renderIndexResult(result),
        ...(result.skipped.length > 0 ? { exit: 1 as const } : {}),
      };
    },
  };
}
