// Which decisions bind a set of paths (ADR-0028): the records in force whose `governs` matches one
// of the paths, and every record in force without `governs`, which binds the whole system.

import { minimatch } from "minimatch";

import type { Adr } from "./record.ts";
import { IN_FORCE } from "./record.ts";

export interface Binding extends Adr {
  /** The given paths a `governs` glob matches; empty for a record that binds the whole system. */
  readonly matched: readonly string[];
}

/** Root-relative paths; none selects every record in force. */
export function binding(adrs: readonly Adr[], paths: readonly string[]): Binding[] {
  const selected: Binding[] = [];
  for (const adr of adrs) {
    if (!IN_FORCE.includes(adr.status)) continue;
    if (adr.governs === null) {
      selected.push({ ...adr, matched: [] });
      continue;
    }
    const { governs } = adr;
    const matched = paths.filter((path) =>
      governs.some((glob) => minimatch(path, glob, { dot: true })),
    );
    if (paths.length > 0 && matched.length === 0) continue;
    selected.push({ ...adr, matched });
  }
  return selected.sort((a, b) => a.number - b.number);
}
