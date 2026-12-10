// `bdk rules checklist`: the rules a role of a stage reads for a set of files, as open items of a
// run's `checklist.md` (`docs/bdk/concepts/rules.md`, "The rules checklist").

import { checkOf, itemId } from "../domain/checklist.ts";
import type { Stage } from "../domain/rule.ts";
import type { ChecklistResult } from "../schema/checklist.ts";
import { rulesFor } from "./for.ts";
import type { RulesDeps } from "./for.ts";

export interface ChecklistInput {
  readonly stage: Stage;
  readonly files: readonly string[];
  /** The plan part the items belong to, `01`; prefixes each item id. */
  readonly part?: string | undefined;
}

export function rulesChecklist(deps: RulesDeps, input: ChecklistInput): ChecklistResult {
  const selected = rulesFor(deps, { stage: input.stage, files: input.files });
  return {
    stage: selected.stage,
    part: input.part ?? null,
    files: selected.files,
    items: selected.rules.map((rule) => ({
      id: itemId(rule.id, input.part),
      rule: rule.id,
      kind: "rule" as const,
      check: checkOf(rule.text),
      status: "open" as const,
    })),
    warnings: selected.warnings,
  };
}
