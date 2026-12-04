// `bdk adr status <adr> [--pr <ref>] [--closed <issue>]... [--open <issue>]...` and
// `bdk adr status --issue <ref> [--pr <ref>]` (ADR-0028).

import type { Command, Input } from "../../shared/cli/index.ts";
import { renderStatus } from "../render/status.ts";
import type { AdrDeps } from "../use-cases/deps.ts";
import { updateStatus } from "../use-cases/status.ts";

function list(value: Input["flags"][string]): readonly string[] {
  if (typeof value === "string") return [value];
  return Array.isArray(value) ? (value as readonly string[]) : [];
}

function one(value: Input["flags"][string]): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export function statusCommand(deps: AdrDeps): Command {
  return {
    verb: "status",
    summary:
      "Add a pull request to the implemented-by of accepted ADRs, derive their status from the states of their issues and rewrite the index",
    arguments: [
      {
        name: "adr",
        description: "The record: ADR-0007, 0007 or 7; without it, --issue names the records",
      },
    ],
    flags: {
      issue: {
        type: "string",
        description:
          "The issue closing now: every accepted ADR listing it, with the states of their other issues read from the tracker (GitHub)",
      },
      pr: { type: "string", description: "The pull request to add to implemented-by" },
      closed: {
        type: "string",
        multiple: true,
        description:
          "With <adr>: an issue of the record that is closed in the tracker: 12, #12, owner/repo#12 or its URL",
      },
      open: {
        type: "string",
        multiple: true,
        description: "With <adr>: an issue of the record that is still open in the tracker",
      },
    },
    run({ args, flags }) {
      const result = updateStatus(deps, {
        adr: args.adr,
        issue: one(flags.issue),
        pr: one(flags.pr),
        closed: list(flags.closed),
        open: list(flags.open),
      });
      return { data: result, text: renderStatus(result) };
    },
  };
}
