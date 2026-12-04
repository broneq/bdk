// The `--json` result of `bdk arch render` (ADR-0028).

import { z } from "zod";

import { REGIONS } from "../domain/diagrams.ts";

export const renderResult = z.object({
  ok: z.boolean(),
  file: z.string().min(1),
  /** Each region and what the render did to it; empty when the map is invalid. */
  regions: z.array(
    z.object({ name: z.enum(REGIONS), change: z.enum(["unchanged", "written", "added"]) }),
  ),
  /** The faults of an invalid map; nothing is written then. */
  problems: z.array(z.string().min(1)),
});

export type RenderResult = z.infer<typeof renderResult>;
