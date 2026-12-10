// The run files `bdk tracker check` reads: `issue.md`, the spec of the `BDK design` comment in
// `issue.json` (the last spec published to the tracker, absent for another tracker or before the
// first publication), `scope-log.md` and the `scope_log` the last publication recorded. Read only.

import { join } from "node:path";

import { CliError } from "../../shared/cli/index.ts";
import type { Files } from "../../shared/fs/index.ts";
import { findPublication, parsePublication } from "../domain/publication.ts";
import { readMeta } from "./local.ts";
import type { RunPaths } from "./local.ts";

export interface CheckFiles {
  readonly body: string;
  /** The spec last published as the `BDK design` comment; undefined without one. */
  readonly base: string | undefined;
  readonly scopeLog: string;
  /** The number of the last scope-log entry published with the design; 0 without a publication. */
  readonly approved: number;
}

export function readCheckFiles(files: Files, root: string, paths: RunPaths): CheckFiles {
  const body = files.readText(join(root, paths.body));
  if (body === undefined) {
    throw new CliError(
      "env/no-local-copy",
      `no local copy of the issue: ${paths.body} is missing`,
      "Fetch the issue first: bdk tracker fetch <issue> --run <id>.",
    );
  }
  const comment =
    files.readText(join(root, paths.meta)) === undefined
      ? undefined
      : findPublication(readMeta(files, root, paths).comments, "design");
  const parsed = comment === undefined ? undefined : parsePublication(comment.body);
  const base =
    parsed === undefined || typeof parsed === "string" || parsed.kind !== "design"
      ? undefined
      : parsed.spec;
  const dir = join(root, paths.body, "..");
  const record = files.readText(join(dir, "design", "published.md")) ?? "";
  const approved = Number(/^scope_log:\s*"?SL-([1-9]\d*)"?\s*$/m.exec(record)?.[1] ?? 0);
  return { body, base, scopeLog: files.readText(join(dir, "scope-log.md")) ?? "", approved };
}
