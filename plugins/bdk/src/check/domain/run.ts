// How one call of `bdk check run` spends its time (ADR-0045): the budget of the call below the
// Bash cap, and how each planned line ended on it.

import type { Outcome } from "./verdict.ts";

/** Milliseconds the call keeps for planning and recording, below the Bash cap. */
export const MARGIN = 10_000;

/** How one planned line ended on this call, with its run time. */
export interface Ran {
  readonly key: string;
  /** `none` for a line the call had no time left to start. */
  readonly outcome: Outcome;
  readonly ms: number;
  /** True when the call's budget, not the item's own timeout, ended the line. */
  readonly cut: boolean;
}

/**
 * The time all lines of one call may take: the Bash tool's cap on the call less a margin for the
 * plan and the record, so the call ends with its record before the tool ends it.
 */
export function budgetOf(cap: number): number {
  return cap - Math.min(MARGIN, Math.floor(cap / 10));
}
