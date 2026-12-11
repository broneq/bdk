// The text of `bdk check run` (ADR-0045): one line on what the call ran and how long it took, a
// note per line the call's budget ended, then the result in the words of `bdk check record`.

import type { Ran } from "../domain/run.ts";
import type { RecordResult } from "../schema/record.ts";
import { renderRecord } from "./record.ts";

/** What the text of a run is made of: the record, its file, and how each line ran. */
export interface RunText {
  readonly result: RecordResult;
  readonly file: string;
  readonly ran: readonly Ran[];
  readonly budget: number;
}

const seconds = (ms: number): string => `${(ms / 1000).toFixed(1)} s`;

export function renderRun(outcome: RunText): string {
  const { result, file, ran, budget } = outcome;
  const started = ran.filter((each) => each.outcome.kind !== "none");
  const took = ran.reduce((sum, each) => sum + each.ms, 0);
  const head =
    ran.length === 0
      ? `check ${result.id}: nothing to run, ${String(result.skipped.length)} skipped`
      : `check ${result.id}: ran ${String(started.length)} of ${String(ran.length)} lines in one call, one after another, in ${seconds(took)} (budget ${seconds(budget)})`;
  const notes = ran
    .filter((each) => each.cut)
    .map(
      (each) =>
        `note: the call's budget of ${seconds(budget)} ${each.outcome.kind === "none" ? "ran out before" : "ended"} ${each.key}; raise env.BASH_MAX_TIMEOUT_MS in .claude/settings.json, or run this check on the agent path (bdk check prepare)`,
    );
  const body = renderRecord(
    result,
    file,
    "the call's budget ran out before it started; run the check again on the agent path",
  );
  return `${[head, ...notes].join("\n")}\n${body}`;
}
