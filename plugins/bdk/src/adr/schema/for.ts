// The `--json` result of `bdk adr for` (ADR-0028).

import { z } from "zod";

import { STATUSES } from "../domain/record.ts";

export const forSchema = z.strictObject({
  index: z.string(),
  files: z.array(z.string()),
  adrs: z.array(
    z.strictObject({
      id: z.string(),
      title: z.string(),
      status: z.enum(STATUSES),
      file: z.string(),
      module: z.string().nullable(),
      governs: z.array(z.string()).nullable(),
      matched: z.array(z.string()),
    }),
  ),
  unreadable: z.array(z.string()),
});

export type ForResult = z.infer<typeof forSchema>;
