import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { CliError } from "../../cli/index.ts";
import { shell } from "../index.ts";

let root: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "bdk-shell-"));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

const pause = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

/** Waits up to 2.5 s for the process to end. */
async function gone(pid: number): Promise<boolean> {
  for (let i = 0; i < 50 && alive(pid); i++) await pause(50);
  return !alive(pid);
}

const pidOf = (): number => Number(readFileSync(join(root, "pid"), "utf8"));

describe("shell", () => {
  it("runs the line in the given directory, with its own redirects, and returns the exit code", async () => {
    const outcome = await shell("{ pwd -P; echo two >&2; exit 3; } > out.txt 2>&1", {
      cwd: root,
      timeout: 10_000,
    });
    expect(outcome).toEqual({ kind: "exit", code: 3 });
    expect(readFileSync(join(root, "out.txt"), "utf8")).toMatch(/bdk-shell-.*\ntwo\n$/);
  });

  it("gives the line stdin at end of file", async () => {
    const outcome = await shell("cat > out.txt; echo done >> out.txt", {
      cwd: root,
      timeout: 10_000,
    });
    expect(outcome).toEqual({ kind: "exit", code: 0 });
    expect(readFileSync(join(root, "out.txt"), "utf8")).toBe("done\n");
  });

  it("kills the line and every process it started at the timeout", async () => {
    const started = Date.now();
    const outcome = await shell(`sleep 60 & echo $! > pid; wait`, { cwd: root, timeout: 500 });
    expect(outcome).toEqual({ kind: "timeout" });
    expect(Date.now() - started).toBeLessThan(10_000);
    expect(await gone(pidOf())).toBe(true);
  });

  it("counts an exit by a signal as 128 plus the signal number", async () => {
    const outcome = await shell("kill -TERM $$", { cwd: root, timeout: 10_000 });
    expect(outcome).toEqual({ kind: "exit", code: 143 });
  });

  it("refuses with an environment error when the shell cannot start", async () => {
    const error = await shell("true", { cwd: root, timeout: 10_000 }, "/no/sh").catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(CliError);
    expect(error).toMatchObject({ code: "env/shell-missing" });
  });

  it("kills what the line left running when it exits", async () => {
    const outcome = await shell(`sleep 60 & echo $! > pid; exit 0`, { cwd: root, timeout: 10_000 });
    expect(outcome).toEqual({ kind: "exit", code: 0 });
    expect(await gone(pidOf())).toBe(true);
  });

  it("kills the running group when the CLI is interrupted", async () => {
    const script = join(root, "run.ts");
    writeFileSync(
      script,
      `import { shell } from ${JSON.stringify(join(import.meta.dirname, "..", "index.ts"))};\n` +
        `await shell('sleep 60 & echo $! > pid; wait', { cwd: ${JSON.stringify(root)}, timeout: 60_000 });\n`,
    );
    const cli = spawn(process.execPath, [script], { stdio: "ignore" });
    const ended = new Promise<string | null>((done) =>
      cli.on("exit", (_code, signal) => {
        done(signal);
      }),
    );
    for (let i = 0; i < 200 && !existsSync(join(root, "pid")); i++) await pause(25);
    await pause(100);
    cli.kill("SIGTERM");
    expect(await ended).toBe("SIGTERM");
    expect(await gone(pidOf())).toBe(true);
  });
});
