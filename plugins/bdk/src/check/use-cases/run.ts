// `bdk check run` (ADR-0045): the opt-in path of a check point in one call. Plans the check as
// `bdk check prepare` does, runs each planned line itself from the project root, one after
// another, and records the outcomes as `bdk check record` does, so `checks/<id>.json` is the same
// as on the agent path (ADR-0011).

import { CliError } from "../../shared/cli/index.ts";
import { bashCap } from "../domain/plan.ts";
import { budgetOf } from "../domain/run.ts";
import type { Ran } from "../domain/run.ts";
import type { CheckDeps } from "./deps.ts";
import { planCheckRun, settingsOf } from "./plan.ts";
import type { PlanInput } from "./plan.ts";
import { recordChecks, roundOf } from "./record.ts";
import type { RecordOutcome } from "./record.ts";

export interface RunInput extends PlanInput {
  readonly round?: string | undefined;
}

export interface RunOutcome extends RecordOutcome {
  readonly ran: readonly Ran[];
  /** Milliseconds all lines of the call may take: the Bash cap less the margin. */
  readonly budget: number;
}

export async function runCheckPoint(deps: CheckDeps, input: RunInput): Promise<RunOutcome> {
  roundOf(input.round, "run");
  const { settings } = settingsOf(deps);
  if (settings.execution.checks !== "cli") {
    throw new CliError(
      "env/checks-by-agent",
      `execution.checks is ${settings.execution.checks}: the agent runs this project's checks, each line as its own Bash call`,
      `Run bdk check prepare ${input.runDir} ${input.id} with the same flags, each line it prints, then bdk check record; or set execution.checks to cli in your own layer: bdk config set execution.checks cli --layer local.`,
    );
  }
  const { plan } = planCheckRun(deps, input, "run");
  const budget = budgetOf(bashCap(deps.env.BASH_MAX_TIMEOUT_MS));
  const deadline = deps.now() + budget;
  const ran: Ran[] = [];
  for (const check of plan.checks) {
    const key = `${check.kind}-${check.tool}`;
    const left = deadline - deps.now();
    if (left <= 0) {
      ran.push({ key, outcome: { kind: "none" }, ms: 0, cut: true });
      continue;
    }
    const own = check.timeout * 1000;
    const started = deps.now();
    const outcome = await deps.shell(check.line, { cwd: plan.cwd, timeout: Math.min(own, left) });
    ran.push({
      key,
      outcome,
      ms: deps.now() - started,
      cut: outcome.kind === "timeout" && left < own,
    });
  }
  const recorded = recordChecks(deps, {
    runDir: input.runDir,
    id: input.id,
    exits: ran.flatMap(({ key, outcome }) =>
      outcome.kind === "exit" ? [`${key}=${String(Math.min(outcome.code, 255))}`] : [],
    ),
    timedOut: ran.flatMap(({ key, outcome }) => (outcome.kind === "timeout" ? [key] : [])),
    round: input.round,
  });
  return { ...recorded, ran, budget };
}
