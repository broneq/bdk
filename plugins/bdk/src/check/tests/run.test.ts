import { describe, expect, it } from "vitest";

import { CliError } from "../../shared/cli/index.ts";
import { renderRun } from "../render/run.ts";
import { recordResult } from "../schema/record.ts";
import { planCheckRun } from "../use-cases/plan.ts";
import { recordChecks } from "../use-cases/record.ts";
import { budgetOf } from "../domain/run.ts";
import { runCheckPoint } from "../use-cases/run.ts";
import type { RunInput } from "../use-cases/run.ts";
import { fakeClock, fakeGit, fakeShell, memory, ROOT, RUN } from "./memory.ts";
import type { Scripted } from "./memory.ts";

// `bdk check run` against an in-memory file system, a fake shell and a fake clock (ADR-0045).

const SETTINGS = `tools:
  test:
    - id: unit
      command: vitest run {files}
  lint:
    - id: eslint
      command: eslint .
      timeout: 30
`;

const CLI = "execution:\n  checks: cli\n";

const SCRIPT: Readonly<Record<string, Scripted>> = {
  "vitest run": { output: "1 failed\n", outcome: { kind: "exit", code: 1 }, ms: 4_000 },
  "eslint .": { output: "clean\n", outcome: { kind: "exit", code: 0 }, ms: 1_000 },
};

function project(
  options: {
    readonly local?: string | null;
    readonly script?: Readonly<Record<string, Scripted>>;
    readonly env?: Record<string, string>;
  } = {},
) {
  const { local = CLI, script = SCRIPT, env = {} } = options;
  const files = memory({
    [`${ROOT}/.bdk/settings.yaml`]: SETTINGS,
    ...(local === null ? {} : { [`${ROOT}/.bdk/settings.local.yaml`]: local }),
    [`${ROOT}/${RUN}/state.json`]: "{}",
  });
  const clock = fakeClock();
  const shell = fakeShell(files, clock, ROOT, script);
  const deps = {
    files,
    git: fakeGit({}),
    cwd: ROOT,
    home: "/home/me",
    env,
    pluginRoot: "/plugin",
    shell,
    now: clock,
  };
  return { files, shell, deps };
}

const input = (extra: Partial<RunInput> = {}): RunInput => ({
  runDir: RUN,
  id: "02",
  scope: ["src/a.ts"],
  ...extra,
});

async function failure(action: () => Promise<unknown>): Promise<CliError> {
  const error = await action().catch((caught: unknown) => caught);
  if (error instanceof CliError) return error;
  throw new Error("expected a CliError");
}

describe("runCheckPoint", () => {
  it("runs each planned line from the project root with its timeout and records the result", async () => {
    const { files, shell, deps } = project();
    const outcome = await runCheckPoint(deps, input());
    expect(shell.calls).toEqual([
      {
        line: `vitest run src/a.ts </dev/null > ${RUN}/checks/02/test-unit.txt 2>&1`,
        // The item's 600 s, cut to what is left of the call's budget.
        options: { cwd: ROOT, timeout: 590_000 },
      },
      {
        line: `eslint . </dev/null > ${RUN}/checks/02/lint-eslint.txt 2>&1`,
        options: { cwd: ROOT, timeout: 30_000 },
      },
    ]);
    expect(outcome.result.verdict).toBe("fail");
    expect(outcome.result.checks.map((check) => [check.status, check.exit])).toEqual([
      ["fail", 1],
      ["pass", 0],
    ]);
    expect(recordResult.parse(outcome.result)).toEqual(outcome.result);
    expect(outcome.file).toBe(`${RUN}/checks/02.json`);
    expect(files.data.get(`${ROOT}/${RUN}/checks/02/plan.json`)).toBeDefined();
    expect(files.data.get(`${ROOT}/${RUN}/checks/02/test-unit.txt`)).toBe("1 failed\nexit 1\n");
    expect(outcome.ran).toEqual([
      { key: "test-unit", outcome: { kind: "exit", code: 1 }, ms: 4_000, cut: false },
      { key: "lint-eslint", outcome: { kind: "exit", code: 0 }, ms: 1_000, cut: false },
    ]);
    expect(outcome.budget).toBe(590_000);
  });

  it("writes the same checks/<id>.json and outputs as prepare, the agent's lines and record", async () => {
    const cli = project();
    await runCheckPoint(cli.deps, input({ round: "2" }));

    const agent = project({ local: null });
    const { plan } = planCheckRun(agent.deps, input());
    for (const check of plan.checks) {
      const scripted = check.command.startsWith("vitest")
        ? SCRIPT["vitest run"]
        : SCRIPT["eslint ."];
      agent.files.writeText(`${ROOT}/${check.output}`, scripted?.output ?? "");
    }
    recordChecks(agent.deps, {
      runDir: RUN,
      id: "02",
      exits: ["test-unit=1", "lint-eslint=0"],
      round: "2",
    });

    const written = (files: typeof cli.files) =>
      [...files.data.entries()].filter(
        ([path]) => path.includes("/checks/") || path.includes("/review/"),
      );
    expect(written(cli.files)).toEqual(written(agent.files));
  });

  it("records a line its own timeout ended as timeout, not cut by the call's budget", async () => {
    const { deps } = project({
      script: { ...SCRIPT, "eslint .": { output: "slow\n", outcome: { kind: "timeout" } } },
    });
    const outcome = await runCheckPoint(deps, input());
    expect(outcome.result.checks[1]).toMatchObject({ status: "timeout", exit: null });
    expect(outcome.ran[1]).toMatchObject({ cut: false, ms: 30_000 });
  });

  it("gives each line at most what is left of the call's budget, and runs none once it is spent", async () => {
    const { shell, deps } = project({
      env: { BASH_MAX_TIMEOUT_MS: "100000" },
      script: { ...SCRIPT, "vitest run": { output: "hang\n", outcome: { kind: "timeout" } } },
    });
    const outcome = await runCheckPoint(deps, input());
    expect(outcome.budget).toBe(90_000);
    expect(shell.calls.map((call) => call.options.timeout)).toEqual([90_000]);
    expect(outcome.ran).toEqual([
      { key: "test-unit", outcome: { kind: "timeout" }, ms: 90_000, cut: true },
      { key: "lint-eslint", outcome: { kind: "none" }, ms: 0, cut: true },
    ]);
    expect(outcome.result.checks.map((check) => check.status)).toEqual(["timeout", "not-run"]);
    const text = renderRun(outcome);
    expect(text.split("\n").slice(0, 3)).toEqual([
      "check 02: ran 1 of 2 lines in one call, one after another, in 90.0 s (budget 90.0 s)",
      "note: the call's budget of 90.0 s ended test-unit; raise env.BASH_MAX_TIMEOUT_MS in .claude/settings.json, or run this check on the agent path (bdk check prepare)",
      "note: the call's budget of 90.0 s ran out before lint-eslint; raise env.BASH_MAX_TIMEOUT_MS in .claude/settings.json, or run this check on the agent path (bdk check prepare)",
    ]);
    expect(text).toContain(
      "    the call's budget ran out before it started; run the check again on the agent path\n",
    );
  });

  it("records a plan with nothing to run as verdict none, running no line", async () => {
    const { shell, deps } = project();
    const outcome = await runCheckPoint(deps, input({ kinds: ["build"] }));
    expect(shell.calls).toEqual([]);
    expect(outcome.result.verdict).toBe("none");
    expect(renderRun(outcome).split("\n")[0]).toBe("check 02: nothing to run, 0 skipped");
  });

  it("refuses when execution.checks is agent, the default, and runs nothing", async () => {
    const { files, shell, deps } = project({ local: null });
    const error = await failure(() => runCheckPoint(deps, input()));
    expect(error.code).toBe("env/checks-by-agent");
    expect(error.message).toBe(
      "execution.checks is agent: the agent runs this project's checks, each line as its own Bash call",
    );
    expect(error.hint).toContain(`bdk check prepare ${RUN} 02`);
    expect(error.hint).toContain("bdk config set execution.checks cli --layer local");
    expect(shell.calls).toEqual([]);
    expect([...files.data.keys()].some((path) => path.includes("/checks/"))).toBe(false);
  });

  it("refuses an invalid round before it runs a line, naming bdk check run", async () => {
    const { shell, deps } = project();
    const error = await failure(() => runCheckPoint(deps, input({ round: "0" })));
    expect(error.code).toBe("usage/invalid-argument");
    expect(error.hint).toBe("Run bdk check run --help.");
    expect(shell.calls).toEqual([]);
  });

  it("names bdk check run in the hint of an invalid prepare flag", async () => {
    const { deps } = project();
    const error = await failure(() => runCheckPoint(deps, input({ at: "never" })));
    expect(error.hint).toBe("Run bdk check run --help.");
  });

  it("refuses execution.checks set in the committed project layer", async () => {
    const files = memory({ [`${ROOT}/.bdk/settings.yaml`]: `${SETTINGS}${CLI}` });
    const deps = { ...project().deps, files };
    const error = await failure(() => runCheckPoint(deps, input()));
    expect(error.code).toBe("env/config-invalid");
    expect(error.message).toContain("execution.checks: set it only in your own layer");
  });
});

describe("budgetOf", () => {
  it("keeps 10 s of the Bash cap for the plan and the record, at most a tenth of a small cap", () => {
    expect(budgetOf(600_000)).toBe(590_000);
    expect(budgetOf(1_800_000)).toBe(1_790_000);
    expect(budgetOf(50_000)).toBe(45_000);
  });
});
