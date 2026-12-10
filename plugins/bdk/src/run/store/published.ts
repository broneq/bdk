// The publication record of a stage (ADR-0041, `docs/bdk/concepts/run-state.md`): the frontmatter
// file `design/published.md` or `plan/published.md` that `bdk tracker publish` writes when it
// published the stage's result to the tracker, and `bdk tracker fetch` when it rebuilt the run from
// there. Its input says what was published; an edit after it makes it stale (ADR-0031).

import { join } from "node:path";
import { z } from "zod";

import type { Files } from "../../shared/fs/index.ts";
import type { Input, InputKind } from "../domain/inputs.ts";
import { inputSchema, RUNS_DIR } from "./inputs.ts";

/** The run-directory-relative path of the publication record of each stage. */
export const PUBLISHED: Readonly<Record<InputKind, string>> = {
  design: "design/published.md",
  plan: "plan/published.md",
};

/** The frontmatter of a publication record. */
export const publishedFile = z.strictObject({
  /** The tracker comment that holds the stage's result: its URL, or what the tracker names it by. */
  comment: z.string().min(1).optional(),
  /** A sub-issue designed by its parent's design (`design: none`): the parent's Change. */
  parent: z
    .string()
    .regex(/^[a-z0-9][a-z0-9-]*$/, "must match ^[a-z0-9][a-z0-9-]*$")
    .optional(),
  /** The last scope-log entry published with the design, `SL-<n>`, or `none`. */
  scope_log: z.string().min(1).optional(),
  input: inputSchema.optional(),
});

export type PublishedRecord = z.infer<typeof publishedFile>;

/** Writes the publication record of `kind` whole; a JSON string is a YAML string too. */
export function writePublished(
  files: Files,
  cwd: string,
  change: string,
  kind: InputKind,
  record: { readonly comment: string; readonly scopeLog?: string; readonly input: Input },
): string {
  const file = join(RUNS_DIR, change, PUBLISHED[kind]);
  const lines = ["---", `comment: ${JSON.stringify(record.comment)}`];
  if (record.scopeLog !== undefined) lines.push(`scope_log: ${JSON.stringify(record.scopeLog)}`);
  lines.push("input:");
  for (const [path, hash] of Object.entries(record.input)) lines.push(`  ${path}: ${hash}`);
  lines.push("---", "");
  files.writeText(join(cwd, file), lines.join("\n"));
  return file;
}
