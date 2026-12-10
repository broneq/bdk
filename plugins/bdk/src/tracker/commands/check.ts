// `bdk tracker check --run <id>`: exit 1 with the same result when `issue.md` breaks the body
// format or an acceptance criterion changed without a scope-log entry.

import type { Command } from "../../shared/cli/index.ts";
import { renderCheck } from "../render/check.ts";
import { check } from "../use-cases/check.ts";
import type { TrackerDeps } from "../use-cases/github.ts";
import { RUN, text } from "./flags.ts";

export function checkCommand(deps: TrackerDeps): Command {
  return {
    verb: "check",
    summary:
      "Check the local copy issue.md: its headings, AC ids and scenario form, and each AC changed since the last published design without a scope-log entry",
    flags: { run: RUN },
    exits: [
      {
        code: 1,
        when: "issue.md breaks the body format, or an AC changed since the last published design has no scope-log entry after it",
      },
    ],
    run(input) {
      const result = check(deps, text(input, "run", "check", true));
      return {
        data: result,
        text: renderCheck(result),
        ...(result.ok ? {} : { exit: 1 as const }),
      };
    },
  };
}
