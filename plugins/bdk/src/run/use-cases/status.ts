// `bdk run status`: the open stage of one Change, derived from its run files, and its parts
// (`docs/bdk/concepts/run-state.md`).

import { join } from "node:path";

import { listFindings } from "../../findings/index.ts";
import type { Files } from "../../shared/fs/index.ts";
import { derive } from "../domain/status.ts";
import type { Fold } from "../domain/status.ts";
import type { StatusResult } from "../schema/status.ts";
import { onlyChange, readChange } from "../store/status.ts";

export interface RunDeps {
  readonly files: Files;
  /** The project root: the working directory of the command. */
  readonly cwd: string;
}

/** The last round's log folded by the `findings` slice; skipped lines become warnings. */
function lastRound({ files, cwd }: RunDeps, log: string | undefined, warnings: string[]): Fold {
  if (log === undefined) return { blockers: 0, fixes: 0 };
  const view = listFindings(files, { log: join(cwd, log) });
  for (const { line, reason } of view.skipped)
    warnings.push(`${log} line ${String(line)}: ${reason}, skipped`);
  return {
    blockers: view.findings.filter(
      (finding) => finding.level === "blocker" && finding.decision === null,
    ).length,
    fixes: view.findings.filter((finding) => finding.decision === "fix").length,
  };
}

/** The Change `change`, or without it the only Change under `.bdk/runs/`. */
export function status(deps: RunDeps, change?: string): StatusResult {
  const name = change ?? onlyChange(deps.files, deps.cwd);
  const { lastLog, ...snapshot } = readChange(deps.files, deps.cwd, name);
  const warnings: string[] = [];
  const derived = derive({ ...snapshot, lastRound: lastRound(deps, lastLog, warnings) });
  return {
    change: name,
    ...derived,
    stale: derived.stale.map((each) => ({ ...each })),
    parts: snapshot.parts.map((part) => ({ ...part })),
    warnings,
  };
}
