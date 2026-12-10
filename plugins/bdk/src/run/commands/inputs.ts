// `bdk run inputs <change> --for <design|plan>`: the input block a verifier report or a publication record
// writes into its frontmatter.

import type { Command } from "../../shared/cli/index.ts";
import { CliError } from "../../shared/cli/index.ts";
import { INPUT_KINDS } from "../domain/inputs.ts";
import type { InputKind } from "../domain/inputs.ts";
import { renderInputs } from "../render/inputs.ts";
import type { RunDeps } from "../use-cases/status.ts";
import { inputs } from "../use-cases/inputs.ts";

function kind(value: unknown): InputKind {
  const found = INPUT_KINDS.find((each) => each === value);
  if (found !== undefined) return found;
  throw new CliError(
    "usage/invalid-argument",
    `--for must be ${INPUT_KINDS.join(" or ")}`,
    "design: a design report or design/published.md; plan: a plan report or plan/published.md.",
  );
}

export function inputsCommand(deps: RunDeps): Command {
  return {
    verb: "inputs",
    summary:
      "Print the input block (each input file of a Change with its hash) a verifier report or a publication record holds",
    arguments: [
      { name: "change", description: "The Change, a directory of .bdk/runs/", required: true },
    ],
    flags: {
      for: {
        type: "string",
        description:
          "design (issue.md and a proposed split: a design report, design/published.md) or plan (issue.md, checklist.md and the plan parts: a plan report, plan/published.md)",
      },
    },
    run({ args, flags }) {
      const result = inputs(deps, String(args.change), kind(flags.for));
      return { data: result, text: renderInputs(result) };
    },
  };
}
