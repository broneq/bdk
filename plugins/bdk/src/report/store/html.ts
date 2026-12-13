// The run files `bdk report html` reads in a Change's run directory, `.bdk/runs/<change>/`, and
// the page it writes there (#551, #562). The parts are read through the plan slice, the round
// logs through the findings slice.

import { dirname, join, resolve } from "node:path";

import type { Files } from "../../shared/fs/index.ts";

export const RUNS_DIR = ".bdk/runs";

/** The run file `path` of `change`, relative to the run directory; undefined when missing. */
export function readRunFile(
  files: Files,
  cwd: string,
  change: string,
  path: string,
): string | undefined {
  return files.readText(join(cwd, RUNS_DIR, change, path));
}

/** Whether the run directory of `change` exists. */
export function runExists(files: Files, cwd: string, change: string): boolean {
  return files.list(join(cwd, RUNS_DIR, change)) !== undefined;
}

/** Whether the Change has a plan parts directory. */
export function partsExist(files: Files, cwd: string, change: string): boolean {
  return files.list(join(cwd, RUNS_DIR, change, "plan", "parts")) !== undefined;
}

/** The pass numbers N of the reports `<stage>/verify-N.md`, ascending. */
export function verifyPasses(
  files: Files,
  cwd: string,
  change: string,
  stage: "plan" | "design",
): number[] {
  return (files.list(join(cwd, RUNS_DIR, change, stage)) ?? [])
    .flatMap((entry) => {
      const pass = entry.dir ? undefined : /^verify-(\d+)\.md$/.exec(entry.name)?.[1];
      return pass === undefined ? [] : [Number(pass)];
    })
    .sort((a, b) => a - b);
}

/** The numbers N of the review rounds `review/round-N/`, ascending. */
export function roundNumbers(files: Files, cwd: string, change: string): number[] {
  return (files.list(join(cwd, RUNS_DIR, change, "review")) ?? [])
    .flatMap((entry) => {
      const n = entry.dir ? /^round-(\d+)$/.exec(entry.name)?.[1] : undefined;
      return n === undefined ? [] : [Number(n)];
    })
    .sort((a, b) => a - b);
}

/** The absolute path of the run file `path` of `change`, for a reader of another slice. */
export function runPath(cwd: string, change: string, path: string): string {
  return join(cwd, RUNS_DIR, change, path);
}

/** Whether the repository-relative `path` is a file of the project now; looked up in its directory. */
export function fileExists(files: Files, cwd: string, path: string): boolean {
  const full = resolve(cwd, path);
  const name = full.slice(dirname(full).length + 1);
  return (files.list(dirname(full)) ?? []).some((entry) => entry.name === name && !entry.dir);
}

/** Writes the page to `path`, relative to the run directory; returns it relative to `cwd`. */
export function writePage(
  files: Files,
  cwd: string,
  change: string,
  path: string,
  html: string,
): string {
  files.writeText(join(cwd, RUNS_DIR, change, path), html);
  return join(RUNS_DIR, change, path);
}
