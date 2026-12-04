// Which source directories must belong to a module (ADR-0028): the matches of the map's
// `sources` globs, or, when it sets none, the directories next to each module, so a new directory
// beside the mapped ones fails `bdk arch check` until the map has it.

import { matchesGlob } from "../../shared/glob/index.ts";

import { nests } from "./map.ts";
import type { ModuleMap } from "./map.ts";

/** The globs whose matches must belong to a module, and the globs whose matches are left out. */
export interface Sources {
  readonly include: readonly string[];
  readonly exclude: readonly string[];
}

/**
 * The map's `sources`, or the parent of every module path with `/*`; a module at the top level
 * adds none, so the project root's own directories are never required to be modules by default.
 */
export function sourcesOf(map: ModuleMap): Sources {
  const globs =
    map.sources ??
    map.modules
      .filter((each) => each.path.includes("/"))
      .map((each) => `${each.path.slice(0, each.path.lastIndexOf("/"))}/*`);
  const unique = [...new Set(globs.map((glob) => glob.replace(/\/+$/, "")))];
  return {
    include: unique.filter((glob) => !glob.startsWith("!")),
    exclude: unique.filter((glob) => glob.startsWith("!")).map((glob) => glob.slice(1)),
  };
}

/** True when a path segment holds a glob character. */
export function isGlob(segment: string): boolean {
  return /[*?[\]{}!]/.test(segment);
}

/**
 * True when the directory name matches one segment of a glob. A dot directory matches only a
 * segment that starts with a dot, so `src/*` never makes a tool's `src/.cache` a source directory.
 */
export function matchesSegment(name: string, segment: string): boolean {
  if (name.startsWith(".") && !segment.startsWith(".")) return false;
  return matchesGlob(name, segment);
}

/** True when the directory is one of the excluded globs' matches or lies inside one, dot ones too. */
export function isExcluded(dir: string, exclude: readonly string[]): boolean {
  return exclude.some((glob) => matchesGlob(dir, glob) || matchesGlob(dir, `${glob}/**`));
}

/** True when the directory is a module path, lies inside one, or holds one. */
export function belongs(dir: string, map: ModuleMap): boolean {
  return map.modules.some((each) => nests(dir, each.path));
}
