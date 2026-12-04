// The `--json` result of `bdk adr index` (ADR-0028).

import { z } from "zod";

export const indexSchema = z.strictObject({
  file: z.string(),
  adrs: z.number().int().nonnegative(),
  changed: z.boolean(),
  skipped: z.array(
    z.strictObject({ id: z.string(), file: z.string(), problems: z.array(z.string()) }),
  ),
});

export type IndexResult = z.infer<typeof indexSchema>;
