// What `bdk adr check` finds wrong in a project's ADRs (ADR-0028): pure, so the same records give
// the same problems.

import type { Adr, Unreadable } from "./record.ts";
import { idOf, isAdr } from "./record.ts";

export const CHECKS = [
  "record",
  "layout",
  "number",
  "index",
  "supersession",
  "implemented-by",
  "module",
] as const;
export type Check = (typeof CHECKS)[number];

export interface Problem {
  readonly check: Check;
  /** The record's ID; null for a problem of the whole set, such as the index. */
  readonly adr: string | null;
  readonly file: string;
  readonly message: string;
}

export interface CheckInput {
  readonly records: readonly (Adr | Unreadable)[];
  /** Numbered files in the wrong place: directly in the ADR directory of the `modules` layout. */
  readonly misplaced: readonly string[];
  readonly index: { readonly file: string; readonly text: string | undefined };
  /** The index as `bdk adr index` writes it from the readable records. */
  readonly expected: string;
  /** The module ids of the module map; null when the project has no map. */
  readonly modules: readonly string[] | null;
}

function supersession(adrs: readonly Adr[]): Problem[] {
  const byNumber = new Map(adrs.map((adr) => [adr.number, adr]));
  const problems: Problem[] = [];
  const add = (adr: Adr, message: string): void => {
    problems.push({ check: "supersession", adr: adr.id, file: adr.file, message });
  };
  for (const adr of adrs) {
    for (const number of adr.supersedes) {
      const old = byNumber.get(number);
      if (old === undefined) add(adr, `supersedes ${idOf(number)}, which does not exist`);
      else if (!old.supersededBy.includes(adr.number)) {
        add(adr, `supersedes ${old.id}, whose superseded_by does not name ${adr.id}`);
      }
    }
    for (const number of adr.supersededBy) {
      const next = byNumber.get(number);
      if (next === undefined) add(adr, `superseded_by ${idOf(number)}, which does not exist`);
      else if (!next.supersedes.includes(adr.number)) {
        add(adr, `superseded_by ${next.id}, whose supersedes does not name ${adr.id}`);
      }
    }
    if (adr.status === "superseded" && adr.supersededBy.length === 0) {
      add(adr, "status is superseded but superseded_by names no ADR");
    }
    if (adr.status !== "superseded" && adr.supersededBy.length > 0) {
      add(
        adr,
        `superseded_by names ${adr.supersededBy.map(idOf).join(", ")} but status is ${adr.status}`,
      );
    }
  }
  return problems;
}

function implementedBy(adr: Adr): string | undefined {
  const prs = adr.implementedBy.length;
  if (adr.status === "proposed" && prs > 0) {
    return "a proposed decision lists implemented-by; it is implemented only once accepted";
  }
  if ((adr.status === "implemented" || adr.status === "partially-implemented") && prs === 0) {
    return `status is ${adr.status} but implemented-by lists no pull request`;
  }
  return undefined;
}

export function checkAdrs(input: CheckInput): Problem[] {
  const { records, misplaced, index, expected, modules } = input;
  const problems: Problem[] = [];
  const adrs = records.filter(isAdr);

  for (const record of records) {
    if (isAdr(record)) continue;
    for (const message of record.problems) {
      problems.push({ check: "record", adr: record.id, file: record.file, message });
    }
  }
  for (const file of misplaced) {
    problems.push({
      check: "layout",
      adr: null,
      file,
      message:
        "a record directly in the ADR directory; move it into global/ or its module's directory",
    });
  }

  const files = new Map<number, string[]>();
  for (const record of records)
    files.set(record.number, [...(files.get(record.number) ?? []), record.file]);
  for (const [number, same] of files) {
    if (same.length < 2) continue;
    problems.push({
      check: "number",
      adr: idOf(number),
      file: same[1] ?? "",
      message: `${idOf(number)} is used by ${same.join(", ")}; numbers are global across modules`,
    });
  }

  if (records.length > 0 || index.text !== undefined) {
    if (index.text === undefined) {
      problems.push({
        check: "index",
        adr: null,
        file: index.file,
        message: "the index is missing; run bdk adr index",
      });
    } else if (index.text !== expected) {
      problems.push({
        check: "index",
        adr: null,
        file: index.file,
        message: "the index differs from the frontmatter of the records; run bdk adr index",
      });
    }
  }

  problems.push(...supersession(adrs));

  for (const adr of adrs) {
    const message = implementedBy(adr);
    if (message !== undefined) {
      problems.push({ check: "implemented-by", adr: adr.id, file: adr.file, message });
    }
  }

  if (modules !== null) {
    const known = new Set(["global", ...modules]);
    const reported = new Set<string>();
    for (const record of records) {
      if (record.module === null || known.has(record.module) || reported.has(record.module))
        continue;
      reported.add(record.module);
      problems.push({
        check: "module",
        adr: record.id,
        file: record.file,
        message: `the directory ${record.module}/ names no module of the module map`,
      });
    }
  }
  return problems;
}
