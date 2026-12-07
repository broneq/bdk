// The `--json` result of `bdk tracker split`.

import { z } from "zod";

import { SUB_DESIGNS } from "../domain/split.ts";
import { issueSummary } from "./issue.ts";

export const splitResult = issueSummary.extend({
  /** Every entry of the split file, created now or found by its title. */
  split: z.array(
    z.object({
      key: z.string(),
      ref: z.string(),
      url: z.string(),
      created: z.boolean(),
      /** `light`: starts at the plan; `full`: runs a design of its own (ADR-0032). */
      design: z.enum(SUB_DESIGNS),
    }),
  ),
  /** The blocked-by relations added now. */
  relationsAdded: z.array(z.object({ blocked: z.string(), blocker: z.string() })),
});

export type SplitResult = z.infer<typeof splitResult>;
