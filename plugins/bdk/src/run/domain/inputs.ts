// The input of a verifier report or a publication record (ADR-0031, `docs/bdk/concepts/run-state.md`,
// "Input hashes"): the run files it judged, each with a hash of its text. A file is stale when the
// input it recorded no longer matches the files as they are now.

import { createHash } from "node:crypto";

import { checklistDefinition } from "./checklist.ts";

export const INPUT_KINDS = ["design", "plan"] as const;
/** `design`: a design report and `design/published.md`; `plan`: a plan report and `plan/published.md`. */
export type InputKind = (typeof INPUT_KINDS)[number];

/** Run-directory-relative path of each input file, to the hash of its text. */
export type Input = Readonly<Record<string, string>>;

/** The hash an input records for a file: the first 16 hex digits of the SHA-256 of its text. */
export function hashText(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex").slice(0, 16);
}

/** The hash an input records for the run file `path`: `checklist.md` is hashed by its definition. */
export function hashFile(path: string, text: string): string {
  return hashText(path === "checklist.md" ? checklistDefinition(text) : text);
}

/** Which input files of a kind a run directory holds, from its file names. */
export interface InputNames {
  /** `issue.md` exists. */
  readonly issue: boolean;
  /** `design/split.json` and `design/sub-<key>.md` of a proposed split, by name. */
  readonly split: readonly string[];
  /** The plan part files `plan/parts/NN.md`, by name. */
  readonly parts: readonly string[];
  /** `checklist.md` exists: its definition joins the plan input. */
  readonly checklist: boolean;
}

/** The run-directory-relative paths a kind of input covers, in a stable order. */
export function inputPaths(kind: InputKind, names: InputNames): string[] {
  const issue = names.issue ? ["issue.md"] : [];
  const own =
    kind === "design"
      ? names.split.map((name) => `design/${name}`)
      : [
          ...(names.checklist ? ["checklist.md"] : []),
          ...names.parts.map((name) => `plan/parts/${name}`),
        ];
  return [...issue, ...[...own].sort()];
}

/**
 * Why a recorded input no longer matches the current one, or null when it does. The first
 * difference in path order wins: a changed file, a file gone, or a new file the input lacks.
 */
export function staleBy(recorded: Input, current: Input): string | null {
  const others = [...new Set([...Object.keys(recorded), ...Object.keys(current)])]
    .filter((path) => path !== "issue.md")
    .sort();
  for (const path of ["issue.md", ...others]) {
    const was = recorded[path];
    const now = current[path];
    if (was === now) continue;
    if (now === undefined) return `${path} is gone`;
    if (was === undefined) return `${path} is new`;
    return `${path} changed`;
  }
  return null;
}
