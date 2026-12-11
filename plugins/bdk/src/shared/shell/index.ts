// The shell boundary (ADR-0045): runs one line of a check plan through `/bin/sh -c` from the
// project root, stdin and both output streams of the shell itself closed (the line redirects its
// own), and kills the line's whole process group at its timeout and when it exits, so test runner
// workers and a server a suite started do not outlive it.

import { spawn } from "node:child_process";
import { constants } from "node:os";

import { CliError } from "../cli/index.ts";

export interface ShellOptions {
  /** Where the line runs. */
  readonly cwd: string;
  /** Milliseconds before the process group is killed. */
  readonly timeout: number;
}

export type ShellOutcome =
  { readonly kind: "exit"; readonly code: number } | { readonly kind: "timeout" };

export type Shell = (line: string, options: ShellOptions) => Promise<ShellOutcome>;

/** Signals that end the CLI; the running group is killed first, so no check outlives it. */
const ENDING = ["SIGINT", "SIGTERM", "SIGHUP"] as const;

/**
 * Runs `line`; `sh` is replaced only in tests. A signal exit counts as 128 plus its number, as a
 * shell reports it. Whatever the line left running in its process group is killed when the shell
 * exits, at the timeout, and when the CLI itself is interrupted.
 */
export function shell(line: string, options: ShellOptions, sh = "/bin/sh"): Promise<ShellOutcome> {
  return new Promise((resolve, reject) => {
    // `detached` gives the shell its own process group, which is killed as a whole.
    const child = spawn(sh, ["-c", line], {
      cwd: options.cwd,
      stdio: "ignore",
      detached: true,
    });
    const killGroup = (): void => {
      if (child.pid === undefined) return;
      // The shell first: a group kill is not atomic.
      for (const pid of [child.pid, -child.pid]) {
        try {
          process.kill(pid, "SIGKILL");
        } catch {
          // Already gone.
        }
      }
    };
    const interrupted = (signal: NodeJS.Signals): void => {
      killGroup();
      done();
      process.kill(process.pid, signal);
    };
    const done = (): void => {
      clearTimeout(timer);
      for (const signal of ENDING) process.off(signal, interrupted);
    };
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      killGroup();
    }, options.timeout);
    for (const signal of ENDING) process.on(signal, interrupted);
    child.on("error", (error) => {
      done();
      if ((error as { code?: unknown }).code === "ENOENT") {
        reject(
          new CliError(
            "env/shell-missing",
            `cannot start ${sh} in ${options.cwd}`,
            "check that the directory exists and /bin/sh runs, or run the checks on the agent path (bdk check prepare)",
          ),
        );
        return;
      }
      reject(error);
    });
    child.on("exit", (code, signal) => {
      done();
      killGroup();
      if (timedOut) {
        resolve({ kind: "timeout" });
        return;
      }
      resolve({
        kind: "exit",
        code: code ?? 128 + (signal === null ? 0 : constants.signals[signal]),
      });
    });
  });
}
