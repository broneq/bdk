// The split of a change into sub-issues (ADR-0028, "Large changes split into sub-issues"):
// the rules a split file must keep, and what of it GitHub does not hold yet.

import type { SubIssue } from "./github.ts";

export interface PlannedSub {
  /** The name other entries of the file use for it in `blocked-by`. */
  readonly key: string;
  readonly title: string;
  readonly body: string;
  /** The keys of the entries it waits for. */
  readonly blockedBy: readonly string[];
  /**
   * The design the sub-issue gets (ADR-0032): `light` takes its scenarios from the parent's design
   * and starts at the plan; `full` runs a design stage of its own, bound by the parent's key
   * decisions.
   */
  readonly design: SubDesign;
}

export const SUB_DESIGNS = ["light", "full"] as const;
export type SubDesign = (typeof SUB_DESIGNS)[number];

/** What is wrong with a split, one sentence per problem; empty when it is sound. */
export function splitProblems(subs: readonly PlannedSub[]): string[] {
  const problems: string[] = [];
  if (subs.length === 0) problems.push("names no sub-issue");
  const keys = new Set<string>();
  const titles = new Set<string>();
  for (const sub of subs) {
    if (keys.has(sub.key)) problems.push(`key ${sub.key} is used twice`);
    if (titles.has(sub.title)) problems.push(`title "${sub.title}" is used twice`);
    keys.add(sub.key);
    titles.add(sub.title);
  }
  for (const sub of subs) {
    for (const blocker of sub.blockedBy) {
      if (blocker === sub.key) problems.push(`${sub.key} is blocked by itself`);
      else if (!keys.has(blocker))
        problems.push(`${sub.key} is blocked by ${blocker}, which no entry is`);
    }
  }
  const cycle = findCycle(subs);
  if (cycle !== undefined) problems.push(`blocked-by forms a cycle: ${cycle.join(" -> ")}`);
  return problems;
}

function findCycle(subs: readonly PlannedSub[]): string[] | undefined {
  const edges = new Map(subs.map((sub) => [sub.key, sub.blockedBy.filter((b) => b !== sub.key)]));
  const done = new Set<string>();
  const path: string[] = [];
  const visit = (key: string): string[] | undefined => {
    const at = path.indexOf(key);
    if (at >= 0) return [...path.slice(at), key];
    if (done.has(key)) return undefined;
    path.push(key);
    for (const next of edges.get(key) ?? []) {
      const found = visit(next);
      if (found !== undefined) return found;
    }
    path.pop();
    done.add(key);
    return undefined;
  };
  for (const sub of subs) {
    const found = visit(sub.key);
    if (found !== undefined) return found;
  }
  return undefined;
}

/**
 * The entries of the split that are not sub-issues of the parent yet. A sub-issue is matched by
 * its title, so running the same split again after a partial failure creates only what is missing.
 */
export function missingSubs(
  subs: readonly PlannedSub[],
  existing: readonly SubIssue[],
): readonly PlannedSub[] {
  const titles = new Set(existing.map((sub) => sub.title));
  return subs.filter((sub) => !titles.has(sub.title));
}

/** The blocked-by relations GitHub does not hold yet, as pairs of keys. */
export function missingRelations(
  subs: readonly PlannedSub[],
  refOf: ReadonlyMap<string, string>,
  existing: readonly SubIssue[],
): readonly { readonly blocked: string; readonly blocker: string }[] {
  const held = new Map(existing.map((sub) => [sub.ref, new Set(sub.blockedBy)]));
  return subs.flatMap((sub) =>
    sub.blockedBy
      .filter((blocker) => {
        const blockedRef = refOf.get(sub.key);
        const blockerRef = refOf.get(blocker);
        return blockedRef === undefined || blockerRef === undefined
          ? true
          : !(held.get(blockedRef)?.has(blockerRef) ?? false);
      })
      .map((blocker) => ({ blocked: sub.key, blocker })),
  );
}
