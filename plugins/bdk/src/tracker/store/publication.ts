// The run files a publication holds (ADR-0041): `issue.md`, the plan overview, `checklist.md` and the plan parts of
// `.bdk/runs/<id>/`, read to publish them and written when the run is rebuilt from the tracker.
// A file the tracker replaces is kept under `replaced/` first, so no local edit is lost.

import { join } from "node:path";

import type { Files } from "../../shared/fs/index.ts";
import type { PublishedFile } from "../domain/publication.ts";
import { RUNS_DIR } from "./local.ts";

/** The run directory of `run`, relative to the project root. */
export function runDir(run: string): string {
  return join(RUNS_DIR, run);
}

/**
 * `plan/overview.md` and `checklist.md`, each when it exists, and every part `plan/parts/NN.md`
 * in path order: the overview first, so a reader of the comment meets the TL;DR before the parts.
 */
export function readPlanFiles(files: Files, root: string, run: string): PublishedFile[] {
  const at = (path: string): string => join(root, runDir(run), path);
  const parts = (files.list(at("plan/parts")) ?? [])
    .filter((entry) => !entry.dir && /^\d{2}\.md$/.test(entry.name))
    .map((entry) => `plan/parts/${entry.name}`);
  return ["plan/overview.md", "checklist.md", ...parts].flatMap((path) => {
    const text = files.readText(at(path));
    return text === undefined ? [] : [{ path, text }];
  });
}

/** The run file `path` (run-directory-relative), undefined when it is missing. */
export function readRunFile(
  files: Files,
  root: string,
  run: string,
  path: string,
): string | undefined {
  return files.readText(join(root, runDir(run), path));
}

/**
 * Replaces the run file `path` with `text`, or deletes it when `text` is undefined; a file that
 * existed is kept as `replaced/<path>` first. Returns the kept copy's run-relative path, if any.
 */
export function replaceRunFile(
  files: Files,
  root: string,
  run: string,
  path: string,
  text: string | undefined,
): string | undefined {
  const target = join(root, runDir(run), path);
  const old = files.readText(target);
  let kept: string | undefined;
  if (old !== undefined) {
    kept = join(runDir(run), "replaced", path);
    files.writeText(join(root, kept), old);
  }
  if (text === undefined) files.remove(target);
  else files.writeText(target, text);
  return kept;
}
