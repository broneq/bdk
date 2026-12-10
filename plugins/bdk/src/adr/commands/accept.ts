// `bdk adr accept --adr <adr>... [--issue <ref>]...` (ADR-0028).

import type { Command, Input } from "../../shared/cli/index.ts";
import { renderAccept } from "../render/accept.ts";
import { acceptAdrs } from "../use-cases/accept.ts";
import type { AdrDeps } from "../use-cases/deps.ts";

function list(value: Input["flags"][string]): readonly string[] {
  if (typeof value === "string") return [value];
  return Array.isArray(value) ? (value as readonly string[]) : [];
}

export function acceptCommand(deps: AdrDeps): Command {
  return {
    verb: "accept",
    summary:
      "Accept proposed ADRs when the design is published: status accepted, the issues that implement them added, the index rewritten",
    flags: {
      adr: {
        type: "string",
        multiple: true,
        description: "A proposed record: ADR-0007, 0007 or 7; an accepted one only gets the issues",
      },
      issue: {
        type: "string",
        multiple: true,
        description: "An issue that implements the records: 12, #12, owner/repo#12 or its URL",
      },
    },
    run({ flags }) {
      const result = acceptAdrs(deps, { adrs: list(flags.adr), issues: list(flags.issue) });
      return { data: result, text: renderAccept(result) };
    },
  };
}
