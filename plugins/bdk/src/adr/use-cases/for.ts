// `bdk adr for`: the decisions in force that bind a set of paths (ADR-0028), so a stage opens
// only those records.

import { isAbsolute, normalize, relative, resolve, sep } from "node:path";

import { isAdr } from "../domain/record.ts";
import { binding } from "../domain/select.ts";
import type { ForResult } from "../schema/for.ts";
import { loadAdrs } from "./deps.ts";
import type { AdrDeps } from "./deps.ts";

/** Where a path the caller named sits relative to the root, `/`-separated. */
function rootRelative(root: string, cwd: string, file: string): string {
  const absolute = isAbsolute(file) ? normalize(file) : resolve(cwd, file);
  return relative(root, absolute).split(sep).join("/");
}

export function adrsFor(deps: AdrDeps, paths: readonly string[]): ForResult {
  const loaded = loadAdrs(deps);
  const files = paths.map((path) => rootRelative(loaded.root, deps.cwd, path));
  return {
    index: loaded.index,
    files,
    adrs: binding(loaded.records.filter(isAdr), files).map((adr) => ({
      id: adr.id,
      title: adr.title,
      status: adr.status,
      file: adr.file,
      module: adr.module,
      governs: adr.governs === null ? null : [...adr.governs],
      matched: [...adr.matched],
    })),
    unreadable: loaded.records.filter((record) => !isAdr(record)).map((record) => record.file),
  };
}
