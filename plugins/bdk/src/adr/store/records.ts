// The ADR files of a project (ADR-0028): the records of the configured layout, the index, and the
// writes of `bdk adr index` and `bdk adr status`.

import { join } from "node:path";

import type { Files } from "../../shared/fs/index.ts";
import { numberOf } from "../domain/record.ts";
import type { Source } from "../domain/record.ts";

export type Layout = "modules" | "flat";

export interface Found {
  readonly sources: readonly Source[];
  /** Numbered files directly in the ADR directory of the `modules` layout. */
  readonly misplaced: readonly string[];
}

/** The numbered `.md` files directly in `dir` (root-relative). */
function numbered(files: Files, root: string, dir: string, module: string | null): Source[] {
  const sources: Source[] = [];
  for (const entry of files.list(join(root, dir)) ?? []) {
    if (entry.dir) continue;
    const number = numberOf(entry.name);
    if (number === undefined) continue;
    const file = `${dir}/${entry.name}`;
    sources.push({ number, file, module, text: files.readText(join(root, file)) ?? "" });
  }
  return sources;
}

/**
 * The records under `dir`: in the `flat` layout the numbered files in it; in the `modules` layout
 * the numbered files of each subdirectory, `global/` and one per module.
 */
export function readRecords(files: Files, root: string, dir: string, layout: Layout): Found {
  if (layout === "flat") return { sources: numbered(files, root, dir, null), misplaced: [] };
  const sources: Source[] = [];
  for (const entry of files.list(join(root, dir)) ?? []) {
    if (entry.dir) sources.push(...numbered(files, root, `${dir}/${entry.name}`, entry.name));
  }
  const misplaced = numbered(files, root, dir, null).map((source) => source.file);
  return { sources, misplaced };
}

export function readFile(files: Files, root: string, file: string): string | undefined {
  return files.readText(join(root, file));
}

export function writeFile(files: Files, root: string, file: string, text: string): void {
  files.writeText(join(root, file), text);
}

export function removeFile(files: Files, root: string, file: string): void {
  files.remove(join(root, file));
}
