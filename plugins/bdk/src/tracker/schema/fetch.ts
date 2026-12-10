// The `--json` result of `bdk tracker fetch`.

import { z } from "zod";

import { issueSummary } from "./issue.ts";

export const fetchResult = issueSummary.extend({
  /** `source/issue.md`: the issue word for word, written by the first fetch of the run only. */
  source: z.object({ path: z.string(), written: z.boolean() }),
});

export type FetchResult = z.infer<typeof fetchResult>;
