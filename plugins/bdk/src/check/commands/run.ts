// `bdk check run <run-dir> <id> [--at <point>] [--changed <ref>] [--scope <path>]... [--tests <path>]... [--kind <kind>]... [--round <n>]`
// (ADR-0045): only when `execution.checks` is `cli`.

import type { Command, Input } from "../../shared/cli/index.ts";
import { renderRun } from "../render/run.ts";
import type { CheckDeps } from "../use-cases/deps.ts";
import { runCheckPoint } from "../use-cases/run.ts";
import { prepareCommand } from "./prepare.ts";

function list(value: Input["flags"][string]): readonly string[] | undefined {
  if (typeof value === "string") return [value];
  return Array.isArray(value) ? (value as readonly string[]) : undefined;
}

export function runCommand(deps: CheckDeps): Command {
  const prepare = prepareCommand(deps);
  return {
    verb: "run",
    summary:
      "Prepare, run and record a check in one call; only when execution.checks is cli in your own settings layer",
    arguments: prepare.arguments ?? [],
    flags: {
      ...prepare.flags,
      round: {
        type: "string",
        description: "Append red checks as findings to review/round-<n>/findings.jsonl",
      },
    },
    exits: [
      {
        code: 1,
        when: "a check is red (failed, timed out or not run); the result is printed",
      },
    ],
    async run({ args, flags }) {
      const outcome = await runCheckPoint(deps, {
        runDir: String(args["run-dir"]),
        id: String(args.id),
        scope: list(flags.scope),
        tests: list(flags.tests),
        at: typeof flags.at === "string" ? flags.at : undefined,
        changed: typeof flags.changed === "string" ? flags.changed : undefined,
        kinds: list(flags.kind),
        round: typeof flags.round === "string" ? flags.round : undefined,
      });
      return {
        data: outcome.result,
        text: renderRun(outcome),
        ...(outcome.result.verdict === "fail" ? { exit: 1 as const } : {}),
      };
    },
  };
}
