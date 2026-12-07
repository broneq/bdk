// `bdk tracker split --run <id> --file <split.json>`.

import type { Command } from "../../shared/cli/index.ts";
import { renderSplit } from "../render/split.ts";
import type { TrackerDeps } from "../use-cases/github.ts";
import { split } from "../use-cases/split.ts";
import { RUN, text } from "./flags.ts";

export function splitCommand(deps: TrackerDeps): Command {
  return {
    verb: "split",
    summary:
      "Create the sub-issues of the change's issue with their blocked-by relations, in one read and at most two writes",
    flags: {
      run: RUN,
      file: {
        type: "string",
        description:
          'JSON {"sub-issues": [{"key", "title", "body" or "body-file", "blocked-by": [keys], "design": "light" or "full"}]}; a sub-issue with the same title is not created again',
      },
    },
    run(input) {
      const result = split(deps, {
        run: text(input, "run", "split", true),
        file: text(input, "file", "split", true),
      });
      return { data: result, text: renderSplit(result) };
    },
  };
}
