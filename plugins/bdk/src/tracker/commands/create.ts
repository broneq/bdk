// `bdk tracker create --title <title> --body-file <file> --run <id>`.

import type { Command } from "../../shared/cli/index.ts";
import { renderCreate } from "../render/create.ts";
import { create } from "../use-cases/create.ts";
import type { TrackerDeps } from "../use-cases/github.ts";
import { RUN, text } from "./flags.ts";

export function createCommand(deps: TrackerDeps): Command {
  return {
    verb: "create",
    summary: "Create the change's issue and its local copy, in one call",
    flags: {
      title: { type: "string", description: "The issue's title" },
      "body-file": { type: "string", description: "The file holding the issue's body" },
      run: RUN,
    },
    run(input) {
      const result = create(deps, {
        title: text(input, "title", "create", true),
        bodyFile: text(input, "body-file", "create", true),
        run: text(input, "run", "create", true),
      });
      return { data: result, text: renderCreate(result) };
    },
  };
}
