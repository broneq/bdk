// The `--json` result of `bdk tracker fetch`.

import { z } from "zod";

import { issueSummary } from "./issue.ts";

/**
 * What the fetch did with one publication comment (ADR-0041): `none` without the comment,
 * `current` when the run files already held it, `rebuilt` when it replaced them, and
 * `unreadable: <why>` for a comment BDK cannot read back, which changes nothing.
 */
const rebuilt = z.union([
  z.enum(["none", "current", "rebuilt"]),
  z.string().regex(/^unreadable: /),
]);

export type Rebuilt = z.infer<typeof rebuilt>;

export const fetchResult = issueSummary.extend({
  /** `source/issue.md`: the issue word for word, written by the first fetch of the run only. */
  source: z.object({ path: z.string(), written: z.boolean() }),
  /** The run files rebuilt from the `BDK design` and `BDK plan` comments. */
  rebuilt: z.object({
    design: rebuilt,
    plan: rebuilt,
    /** The copies of the files the tracker replaced, under `replaced/`. */
    replaced: z.array(z.string()),
  }),
});

export type FetchResult = z.infer<typeof fetchResult>;
