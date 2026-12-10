// The files `bdk run checklist` reads in a Change's run directory: `checklist.md`, the plan part
// names and the findings logs of its review rounds. Read only.

import { join } from "node:path";

import type { Files } from "../../shared/fs/index.ts";
import { RUNS_DIR } from "./inputs.ts";

export const CHECKLIST = "checklist.md";

export interface ChecklistFiles {
  /** The text of `checklist.md`; undefined when the Change has none. */
  readonly text: string | undefined;
  /** The part ids of `plan/parts/NN.md`. */
  readonly parts: readonly string[];
  /** The run-directory-relative path of each round's `findings.jsonl`, in round order. */
  readonly logs: readonly string[];
}

export function readChecklistFiles(files: Files, cwd: string, change: string): ChecklistFiles {
  const at = (...path: string[]): string => join(cwd, RUNS_DIR, change, ...path);
  const parts = (files.list(at("plan", "parts")) ?? [])
    .filter((entry) => !entry.dir && /^\d{2}\.md$/.test(entry.name))
    .map((entry) => entry.name.slice(0, 2));
  const rounds = (files.list(at("review")) ?? [])
    .filter((entry) => entry.dir && /^round-\d+$/.test(entry.name))
    .map((entry) => Number(entry.name.slice("round-".length)))
    .sort((a, b) => a - b);
  const logs = rounds
    .map((round) => `review/round-${String(round)}/findings.jsonl`)
    .filter((log) => files.readText(at(log)) !== undefined);
  return { text: files.readText(at(CHECKLIST)), parts, logs };
}
