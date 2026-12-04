// Where the generated Reference lives and how it is compared and written (ADR-0026).
// Generated pages sit next to the hand-written ones under `docs/<plugin>/`; they are told apart
// by their first line, the `GENERATED` comment.

import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";

import { GENERATED } from "./render.ts";

/** Markdown under `dir`, outside dot directories and `node_modules`. */
function markdown(dir: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: "utf8" })
    .map((path) => path.split("\\").join("/"))
    .filter(
      (path) =>
        path.endsWith(".md") &&
        !path.split("/").some((part) => part.startsWith(".") || part === "node_modules"),
    )
    .sort();
}

/** The generated pages on disk under `dir`, by path. */
export function committedPages(dir: string): Map<string, string> {
  let paths: string[];
  try {
    paths = markdown(dir);
  } catch {
    return new Map();
  }
  return new Map(
    paths
      .map((path): [string, string] => [path, readFileSync(join(dir, path), "utf8")])
      .filter(([, page]) => page.startsWith(GENERATED)),
  );
}

/** Paths whose committed page is missing, different, or no longer generated. */
export function drift(generated: Map<string, string>, committed: Map<string, string>): string[] {
  const paths = new Set([...generated.keys(), ...committed.keys()]);
  return [...paths].filter((path) => generated.get(path) !== committed.get(path)).sort();
}

/** Writes `pages` under `dir` and removes generated pages that are no longer produced. */
export function writePages(dir: string, pages: Map<string, string>): string[] {
  const changed = drift(pages, committedPages(dir));
  for (const path of changed) {
    const target = join(dir, path);
    const page = pages.get(path);
    if (page === undefined) {
      rmSync(target);
    } else {
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, page);
    }
  }
  return changed.map((path) => relative(process.cwd(), join(dir, path)));
}
