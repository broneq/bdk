// `bdk adr status <adr> [--pr <ref>] [--closed <issue>]... [--open <issue>]...` (ADR-0028).

import type { Command, Input } from "../../shared/cli/index.ts";
import { renderStatus } from "../render/status.ts";
import type { AdrDeps } from "../use-cases/deps.ts";
import { updateStatus } from "../use-cases/status.ts";

function list(value: Input["flags"][string]): readonly string[] {
  if (typeof value === "string") return [value];
  return Array.isArray(value) ? (value as readonly string[]) : [];
}

export function statusCommand(deps: AdrDeps): Command {
  return {
    verb: "status",
    summary:
      "Add a pull request to an accepted ADR's implemented-by, derive its status from the states of its issues and rewrite the index",
    arguments: [{ name: "adr", description: "The record: ADR-0007, 0007 or 7", required: true }],
    flags: {
      pr: { type: "string", description: "The pull request to add to implemented-by" },
      closed: {
        type: "string",
        multiple: true,
        description:
          "An issue of the record that is closed in the tracker: 12, #12, owner/repo#12 or its URL",
      },
      open: {
        type: "string",
        multiple: true,
        description: "An issue of the record that is still open in the tracker",
      },
    },
    run({ args, flags }) {
      const result = updateStatus(deps, {
        adr: String(args.adr),
        pr: typeof flags.pr === "string" ? flags.pr : undefined,
        closed: list(flags.closed),
        open: list(flags.open),
      });
      return { data: result, text: renderStatus(result) };
    },
  };
}
