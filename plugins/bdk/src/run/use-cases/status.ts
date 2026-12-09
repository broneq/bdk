// `bdk run status`: the run, the parts of the current Change and the derived stage of every
// queued Change (`docs/bdk/concepts/run-state.md`).

import { basename, join } from "node:path";

import { listFindings } from "../../findings/index.ts";
import { CliError } from "../../shared/cli/index.ts";
import type { Files } from "../../shared/fs/index.ts";
import { GitError } from "../../shared/git/index.ts";
import { derive, runFileName } from "../domain/status.ts";
import type { Fold } from "../domain/status.ts";
import type { StatusResult } from "../schema/status.ts";
import { currentOf, readChange, readRun, RUNS_DIR } from "../store/status.ts";
import type { RunSnapshot } from "../store/status.ts";

export interface RunDeps {
  readonly files: Files;
  /** The project root: the working directory of the command. */
  readonly cwd: string;
  /** Runs `git <args>` in `cwd`: `git` of `shared/git` or a fake in tests. */
  readonly git: (cwd: string, args: readonly string[]) => string;
}

/** Runs git; null when it exits non-zero (no repository, no branch). */
function tryGit({ git, cwd }: RunDeps, args: readonly string[]): string | null {
  try {
    return git(cwd, args).trim();
  } catch (error) {
    if (error instanceof GitError) return null;
    throw error;
  }
}

/**
 * The name of the linked worktree `cwd` is in, null in the main worktree or outside a repository:
 * a linked worktree has a git directory of its own under the common one (ADR-0035).
 */
function linkedWorktree(deps: RunDeps): string | null {
  const dirs = tryGit(deps, [
    "rev-parse",
    "--path-format=absolute",
    "--git-dir",
    "--git-common-dir",
  ]);
  const [gitDir, commonDir] = (dirs ?? "").split("\n");
  if (gitDir === undefined || commonDir === undefined || gitDir === commonDir) return null;
  return basename(gitDir);
}

/** The run file of this checkout, relative to the project root (ADR-0035). */
export function runFile(deps: RunDeps): string {
  return join(RUNS_DIR, runFileName(linkedWorktree(deps)));
}

/**
 * Why there is no run here. A `run.json` whose current Change is checked out in this linked
 * worktree was started here before each checkout had its own run file: it names the rename.
 */
function noRun(deps: RunDeps, file: string): CliError {
  const main = join(RUNS_DIR, runFileName(null));
  const current = file === main ? undefined : currentOf(deps.files, deps.cwd, main);
  const here = current === undefined ? null : tryGit(deps, ["branch", "--show-current"]);
  const hint =
    current !== undefined && here === current
      ? `${main} queues ${current}, checked out in this worktree: it was started here before each checkout had its own run file. Rename it to ${file}.`
      : "Start a run with /bdk:run.";
  return new CliError("env/no-run", `no run: ${file} is missing`, hint);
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

function checkoutRun(deps: RunDeps): RunSnapshot {
  const file = runFile(deps);
  const run = readRun(deps.files, deps.cwd, file);
  if (run === undefined) throw noRun(deps, file);
  return run;
}

/** The run of this checkout's run file, or with `change` that one Change alone, without it. */
export function status(deps: RunDeps, change?: string): StatusResult {
  const run = change === undefined ? checkoutRun(deps) : readChange(deps.files, deps.cwd, change);
  const warnings: string[] = [];
  const changes = run.queue.map(({ change, issue }) => {
    const found = run.changes.get(change);
    if (found === undefined) throw new Error(`no files read for ${change}`);
    const { lastLog, ...snapshot } = found;
    const derived = derive({ ...snapshot, lastRound: lastRound(deps, lastLog, warnings) });
    return {
      change,
      issue,
      current: change === run.current,
      ...derived,
      stale: derived.stale.map((each) => ({ ...each })),
    };
  });
  return {
    file: run.file,
    mode: run.mode,
    current: run.current,
    until: run.until,
    changes,
    parts: [...(run.changes.get(run.current)?.parts ?? [])],
    warnings,
  };
}
