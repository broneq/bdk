// The project tree `bdk arch check` reads (ADR-0028): whether a directory exists, and the
// directories a `sources` glob matches. Read only.

import { join } from "node:path";

import type { Files } from "../../shared/fs/index.ts";
import { isGlob, matchesSegment } from "../domain/coverage.ts";

/** True when the path, relative to the root, is a directory. */
export function isDirectory(files: Files, root: string, path: string): boolean {
  return files.list(join(root, path)) !== undefined;
}

/** The directories, relative to the root, that a glob of one directory level per segment matches. */
export function matchDirs(files: Files, root: string, glob: string): readonly string[] {
  let found: readonly string[] = [""];
  for (const segment of glob.split("/").filter((part) => part !== "")) {
    const next: string[] = [];
    for (const dir of found) {
      const entries = files.list(join(root, dir)) ?? [];
      for (const entry of entries) {
        if (!entry.dir) continue;
        const matched = isGlob(segment)
          ? matchesSegment(entry.name, segment)
          : entry.name === segment;
        if (matched) next.push(dir === "" ? entry.name : `${dir}/${entry.name}`);
      }
    }
    found = next;
  }
  return found.filter((dir) => dir !== "");
}
