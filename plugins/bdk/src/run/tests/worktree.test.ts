import { describe, expect, it } from "vitest";

import { run } from "../../shared/cli/index.ts";
import { GitError } from "../../shared/git/index.ts";
import { runGroup } from "../index.ts";
import { statusResult } from "../schema/status.ts";
import { fakeGit, memoryFiles, ROOT } from "./files.ts";

// One run file per checkout (ADR-0035): worktrees that share `.bdk/runs/` each read their own
// queue, `run.json` in the main worktree and `run.<name>.json` in a linked one.

type Tree = Record<string, string>;
type Git = (cwd: string, args: readonly string[]) => string;

const RUN = ".bdk/runs";

function queue(change: string, issue: number): string {
  return JSON.stringify({
    version: 1,
    mode: "interactive",
    queue: [{ change, issue }],
    current: change,
  });
}

/** The shared `.bdk/runs/` of a main checkout running 2548 and a worktree `wt` running 2540. */
const SHARED: Tree = {
  [`${RUN}/run.json`]: queue("2548-export", 2548),
  [`${RUN}/run.wt.json`]: queue("2540-import", 2540),
  [`${RUN}/2548-export/issue.md`]: "## Proposal\n",
  [`${RUN}/2540-import/issue.md`]: "## Proposal\n",
};

async function bdk(
  tree: Tree,
  git: Git,
  argv: readonly string[] = ["run", "status", "--json"],
): Promise<{ code: number; stdout: string; stderr: string }> {
  let [stdout, stderr] = ["", ""];
  const code = await run({
    argv,
    version: "0.0.0",
    nodeVersion: "24.0.0",
    groups: [runGroup({ files: memoryFiles(tree), cwd: ROOT, git })],
    stdout: (text) => (stdout += text),
    stderr: (text) => (stderr += text),
  });
  return { code, stdout, stderr };
}

async function status(tree: Tree, git: Git): Promise<ReturnType<typeof statusResult.parse>> {
  const { code, stdout, stderr } = await bdk(tree, git);
  expect({ code, stderr }).toEqual({ code: 0, stderr: "" });
  return statusResult.parse(JSON.parse(stdout));
}

/** SHARED before the worktree `wt` wrote its run file. */
function withoutWorktreeRun(): Tree {
  return Object.fromEntries(
    Object.entries(SHARED).filter(([path]) => path !== `${RUN}/run.wt.json`),
  );
}

describe("bdk run status: one run file per checkout", () => {
  it("reads run.json in the main worktree", async () => {
    const result = await status(SHARED, fakeGit());
    expect([result.file, result.current]).toEqual([`${RUN}/run.json`, "2548-export"]);
  });

  it("reads run.<name>.json in a linked worktree", async () => {
    const result = await status(SHARED, fakeGit("wt"));
    expect([result.file, result.current]).toEqual([`${RUN}/run.wt.json`, "2540-import"]);
    expect(result.changes.map(({ change }) => change)).toEqual(["2540-import"]);
  });

  it("names the run file in the text form", async () => {
    const { stdout } = await bdk(SHARED, fakeGit("wt"), ["run", "status"]);
    expect(stdout.split("\n")[0]).toBe(
      `run ${RUN}/run.wt.json: interactive, current 2540-import (1 of 1)`,
    );
  });

  it("reads run.json outside a git repository", async () => {
    const outside: Git = (_cwd, args) => {
      throw new GitError(args, 128, "fatal: not a git repository");
    };
    expect((await status(SHARED, outside)).file).toBe(`${RUN}/run.json`);
  });

  it("env/no-run names the worktree's file, not the main checkout's queue", async () => {
    const tree = withoutWorktreeRun();
    const { code, stdout } = await bdk(tree, fakeGit("wt", "v3/wt"));
    expect({ code, error: (JSON.parse(stdout) as { error: unknown }).error }).toEqual({
      code: 3,
      error: {
        code: "env/no-run",
        message: `no run: ${RUN}/run.wt.json is missing`,
        hint: "Start a run with /bdk:run.",
      },
    });
  });

  it("env/no-run names the rename when run.json was started in this worktree", async () => {
    const tree = withoutWorktreeRun();
    const { code, stdout } = await bdk(tree, fakeGit("wt", "2548-export"));
    expect({ code, error: (JSON.parse(stdout) as { error: unknown }).error }).toEqual({
      code: 3,
      error: {
        code: "env/no-run",
        message: `no run: ${RUN}/run.wt.json is missing`,
        hint: `${RUN}/run.json queues 2548-export, checked out in this worktree: it was started here before each checkout had its own run file. Rename it to ${RUN}/run.wt.json.`,
      },
    });
  });

  it("--change reads one Change alone, in any checkout", async () => {
    const { stdout } = await bdk(SHARED, fakeGit("wt"), [
      "run",
      "status",
      "--change",
      "2548-export",
      "--json",
    ]);
    expect(statusResult.parse(JSON.parse(stdout))).toMatchObject({
      file: null,
      mode: null,
      current: "2548-export",
    });
  });
});
