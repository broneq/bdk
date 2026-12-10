// `bdk rules checklist --stage <stage> [--files <file>]... [--part <NN>]` (`docs/bdk/concepts/rules.md`).

import type { Command } from "../../shared/cli/index.ts";
import { CliError } from "../../shared/cli/index.ts";
import { PART } from "../domain/checklist.ts";
import { STAGES } from "../domain/rule.ts";
import { renderChecklist } from "../render/checklist.ts";
import { rulesChecklist } from "../use-cases/checklist.ts";
import type { RulesDeps } from "../use-cases/for.ts";
import { stageOf } from "./for.ts";

function partOf(value: unknown): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value === "string" && PART.test(value)) return value;
  throw new CliError(
    "usage/invalid-argument",
    `--part must be a two-digit part id such as 01${typeof value === "string" ? `, not ${value}` : ""}`,
    "Run bdk rules checklist --help for its flags.",
  );
}

export function checklistCommand(deps: RulesDeps): Command {
  return {
    verb: "checklist",
    summary:
      "Print one open checklist item per rule a role of a stage follows for a set of files, as checklist.md table rows",
    flags: {
      stage: { type: "string", description: `The stage: ${STAGES.join(", ")} (required)` },
      files: {
        type: "string",
        multiple: true,
        description: "A file the part changes; without any, every path matches",
      },
      part: {
        type: "string",
        description: "The plan part, e.g. 01: each item id becomes <part>.<rule id>",
      },
    },
    run({ flags }) {
      const files = Array.isArray(flags.files) ? flags.files : [];
      const result = rulesChecklist(deps, {
        stage: stageOf(flags.stage, "checklist"),
        files,
        part: partOf(flags.part),
      });
      return { data: result, text: renderChecklist(result) };
    },
  };
}
