// `bdk adr reject --adr <adr>...` (ADR-0028).

import type { Command, Input } from "../../shared/cli/index.ts";
import { renderReject } from "../render/reject.ts";
import type { AdrDeps } from "../use-cases/deps.ts";
import { rejectAdrs } from "../use-cases/reject.ts";

function list(value: Input["flags"][string]): readonly string[] {
  if (typeof value === "string") return [value];
  return Array.isArray(value) ? (value as readonly string[]) : [];
}

export function rejectCommand(deps: AdrDeps): Command {
  return {
    verb: "reject",
    summary: "Delete proposed ADRs the user rejected and rewrite the index",
    flags: {
      adr: {
        type: "string",
        multiple: true,
        description: "A proposed record: ADR-0007, 0007 or 7",
      },
    },
    run({ flags }) {
      const result = rejectAdrs(deps, { adrs: list(flags.adr) });
      return { data: result, text: renderReject(result) };
    },
  };
}
