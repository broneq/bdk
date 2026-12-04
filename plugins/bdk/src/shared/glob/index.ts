// Glob matching of the bdk CLI (ADR-0009, shared because adr, arch, check and rules match
// paths against configured globs). One matcher, so a glob means the same in every command.

import { minimatch } from "minimatch";

/**
 * True when the `/`-separated path matches the glob. `*` and `**` match dot files and dot
 * directories too: a glob written for `src/**` covers `src/.config/x.ts`.
 */
export function matchesGlob(path: string, glob: string): boolean {
  return minimatch(path, glob, { dot: true });
}
