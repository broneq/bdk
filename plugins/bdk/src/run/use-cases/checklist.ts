// `bdk run checklist`: the state of a Change's rules checklist - its format against the plan
// parts, and which items are not closed by a status or a decision of a review round.

import { join } from "node:path";

import { listFindings } from "../../findings/index.ts";
import { itemStates, parseChecklist, partProblems } from "../domain/checklist.ts";
import type { ItemFinding } from "../domain/checklist.ts";
import type { ChecklistResult } from "../schema/checklist.ts";
import { CHECKLIST, readChecklistFiles } from "../store/checklist.ts";
import { RUNS_DIR } from "../store/inputs.ts";
import { existingChange } from "../store/status.ts";
import type { RunDeps } from "./status.ts";

export function checklist(deps: RunDeps, change: string): ChecklistResult {
  const name = existingChange(deps.files, deps.cwd, change);
  const dir = join(RUNS_DIR, name);
  const read = readChecklistFiles(deps.files, deps.cwd, name);
  const file = join(dir, CHECKLIST);
  const empty = { items: 0, open: 0, ok: 0, violation: 0, "n/a": 0, closed: 0 };
  if (read.text === undefined) {
    return {
      change: name,
      file,
      exists: false,
      counts: empty,
      unclosed: [],
      decided: [],
      problems: [],
      warnings: [],
    };
  }
  const parsed = parseChecklist(read.text);
  const warnings: string[] = [];
  const findings: ItemFinding[] = read.logs.flatMap((log) => {
    const view = listFindings(deps.files, { log: join(deps.cwd, dir, log) });
    for (const { line, reason } of view.skipped) {
      warnings.push(`${log} line ${String(line)}: ${reason}, skipped`);
    }
    return view.findings.flatMap((finding) =>
      finding.item === undefined
        ? []
        : [
            {
              id: finding.id,
              item: finding.item,
              level: finding.level,
              decision: finding.decision,
            },
          ],
    );
  });
  const known = new Set(parsed.items.map((item) => item.id));
  for (const finding of findings) {
    if (!known.has(finding.item)) {
      warnings.push(
        `finding ${finding.id} names item ${finding.item}, which ${CHECKLIST} does not list`,
      );
    }
  }
  const states = itemStates(parsed.items, findings);
  const tally = (status: string): number => states.filter((item) => item.status === status).length;
  return {
    change: name,
    file,
    exists: true,
    counts: {
      items: states.length,
      open: tally("open"),
      ok: tally("ok"),
      violation: tally("violation"),
      "n/a": tally("n/a"),
      closed: states.filter((item) => item.closed).length,
    },
    unclosed: states
      .filter((item) => !item.closed)
      .map(({ id, part, kind, check, status, evidence }) => ({
        id,
        part,
        kind,
        check,
        status,
        evidence,
      })),
    decided: states.flatMap((item) =>
      item.decidedBy === null
        ? []
        : [{ id: item.id, status: item.status, finding: item.decidedBy }],
    ),
    problems: [...parsed.problems, ...partProblems(parsed.parts, read.parts)],
    warnings,
  };
}
