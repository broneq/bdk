// The `--json` result of `bdk tracker states`.

import { z } from "zod";

export const statesResult = z.object({
  issues: z.array(
    z.object({
      ref: z.string(),
      title: z.string(),
      state: z.enum(["open", "closed"]),
      url: z.string(),
    }),
  ),
  calls: z.number().int().nonnegative(),
});

export type StatesResult = z.infer<typeof statesResult>;
