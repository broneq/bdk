// `bdk tracker fetch <issue> --run <id>`.

import type { Command } from "../../shared/cli/index.ts";
import { renderFetch } from "../render/fetch.ts";
import { fetch } from "../use-cases/fetch.ts";
import type { TrackerDeps } from "../use-cases/github.ts";
import { RUN, text } from "./flags.ts";

export function fetchCommand(deps: TrackerDeps): Command {
  return {
    verb: "fetch",
    summary:
      "Read the change's issue into the run's local copy, in one call, and rebuild the run from its BDK design and plan comments when they differ: the tracker wins",
    arguments: [
      {
        name: "issue",
        description:
          "42, #42, owner/repo#42 or an issue URL; a bare number is an issue of tracker.address",
        required: true,
      },
    ],
    flags: { run: RUN },
    run(input) {
      const result = fetch(deps, {
        ref: String(input.args.issue),
        run: text(input, "run", "fetch", true),
      });
      return { data: result, text: renderFetch(result) };
    },
  };
}
