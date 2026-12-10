// The `--json` result of `bdk run checklist` (`docs/bdk/concepts/run-state.md`, "The rules checklist").

import { z } from "zod";

import { ITEM_KINDS, ITEM_STATUSES } from "../domain/checklist.ts";

const count = z.int().nonnegative();

export const checklistResult = z.strictObject({
  change: z.string(),
  file: z.string(),
  exists: z.boolean(),
  counts: z.strictObject({
    items: count,
    open: count,
    ok: count,
    violation: count,
    "n/a": count,
    closed: count,
  }),
  /** Every item that is not closed, in file order. */
  unclosed: z.array(
    z.strictObject({
      id: z.string(),
      part: z.string(),
      kind: z.enum(ITEM_KINDS),
      check: z.string(),
      status: z.enum(ITEM_STATUSES),
      evidence: z.string(),
    }),
  ),
  /** Each `open` or `violation` item a finding decided, with that finding's id. */
  decided: z.array(
    z.strictObject({ id: z.string(), status: z.enum(ITEM_STATUSES), finding: z.string() }),
  ),
  problems: z.array(z.string()),
  warnings: z.array(z.string()),
});

export type ChecklistResult = z.infer<typeof checklistResult>;
