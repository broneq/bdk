// The run files `bdk tracker check` reads: `issue.md`, the body of `issue.json` (the last body
// synced to the tracker, absent for another tracker), `scope-log.md` and the `scope_log` the last
// gate approved. Read only.

import { join } from "node:path";

import { CliError } from "../../shared/cli/index.ts";
import type { Files } from "../../shared/fs/index.ts";
import { readLocal } from "./local.ts";
import type { RunPaths } from "./local.ts";

export interface CheckFiles {
  readonly body: string;
  /** The body of the last read or write of the tracker; undefined without `issue.json`. */
  readonly base: string | undefined;
  readonly scopeLog: string;
  /** The number of the last scope-log entry a gate approved; 0 without a gate. */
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
  const base =
    files.readText(join(root, paths.meta)) === undefined
      ? undefined
      : readLocal(files, root, paths).issue.body;
  const dir = join(root, paths.body, "..");
  const approved = ["design", "debug"]
    .map((stage) => files.readText(join(dir, stage, "gate.md")) ?? "")
    .map((text) => /^scope_log:\s*SL-([1-9]\d*)\s*$/m.exec(text)?.[1])
    .reduce((max, n) => Math.max(max, n === undefined ? 0 : Number(n)), 0);
  return { body, base, scopeLog: files.readText(join(dir, "scope-log.md")) ?? "", approved };
}
