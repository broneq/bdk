// `bdk adr for [--files <path>]...` (ADR-0028).

import type { Command } from "../../shared/cli/index.ts";
import { renderFor } from "../render/for.ts";
import type { AdrDeps } from "../use-cases/deps.ts";
import { adrsFor } from "../use-cases/for.ts";

export function forCommand(deps: AdrDeps): Command {
  return {
    verb: "for",
    summary:
      "Print the ADRs in force that bind a set of paths: those whose governs matches, and those without governs",
    flags: {
      files: {
        type: "string",
        multiple: true,
        description: "A path the task works on; without any, every ADR in force",
      },
    },
    run({ flags }) {
      const files = Array.isArray(flags.files) ? (flags.files as readonly string[]) : [];
      const result = adrsFor(deps, files);
      return { data: result, text: renderFor(result) };
    },
  };
}
