// The `--json` result of `bdk git comments` (`docs/bdk/concepts/run-state.md`).

import { z } from "zod";

export const commentsSchema = z.strictObject({
  range: z.string(),
  comments: z.array(
    z.strictObject({
      file: z.string(),
      language: z.string(),
      line: z.number().int().positive(),
      endLine: z.number().int().positive(),
      doc: z.boolean(),
      trailing: z.boolean(),
      text: z.string(),
    }),
  ),
  skipped: z.array(z.string()),
});

export type CommentsResult = z.infer<typeof commentsSchema>;
