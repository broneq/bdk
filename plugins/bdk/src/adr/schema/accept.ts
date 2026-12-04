// The `--json` result of `bdk adr accept` (ADR-0028).

import { z } from "zod";

import { STATUSES } from "../domain/record.ts";

export const acceptSchema = z.strictObject({
  records: z.array(
    z.strictObject({
      id: z.string(),
      file: z.string(),
      previous: z.enum(STATUSES),
      status: z.literal("accepted"),
      issues: z.array(z.string()),
    }),
  ),
  index: z.string(),
});

export type AcceptResult = z.infer<typeof acceptSchema>;
