// The input files of a Change's run directory as they are now, hashed (ADR-0031), and the schema
// of the `input` key a verifier report or a gate file records them in. Read only. `checklist.md`
// is hashed by its definition, the items without their status and evidence.

import { join } from "node:path";
import { z } from "zod";

import type { Files } from "../../shared/fs/index.ts";
import { checklistDefinition } from "../domain/checklist.ts";
import { hashText, inputPaths } from "../domain/inputs.ts";
import type { Input, InputKind } from "../domain/inputs.ts";

export const RUNS_DIR = ".bdk/runs";

/** `input:` in a frontmatter: run-directory-relative path to the hash `bdk run inputs` printed. */
export const inputSchema = z.record(
  z.string().min(1),
  z.string().regex(/^[0-9a-f]{16}$/, "a hash has 16 hex digits"),
);

function names(files: Files, dir: string, pattern: RegExp): string[] {
  return (files.list(dir) ?? [])
    .filter((entry) => !entry.dir && pattern.test(entry.name))
    .map((entry) => entry.name);
}

/** The input of `kind` the run directory of `change` holds now: every file of it, hashed. */
export function currentInput(files: Files, cwd: string, change: string, kind: InputKind): Input {
  const at = (...path: string[]): string => join(cwd, RUNS_DIR, change, ...path);
  const paths = inputPaths(kind, {
    issue: files.readText(at("issue.md")) !== undefined,
    split: names(files, at("design"), /^(split\.json|sub-[a-z0-9-]+\.md)$/),
    parts: names(files, at("plan", "parts"), /^\d{2}\.md$/),
    checklist: files.readText(at("checklist.md")) !== undefined,
  });
  const input: Record<string, string> = {};
  for (const path of paths) {
    const text = files.readText(at(path));
    if (text === undefined) continue;
    input[path] = hashText(path === "checklist.md" ? checklistDefinition(text) : text);
  }
  return input;
}
