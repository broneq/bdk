// The gh boundary (ADR-0009): runs the user's GitHub CLI without a shell, with an optional
// standard input, and returns its stdout. gh holds the credential; the CLI never sees a token.

import { execFileSync } from "node:child_process";

import { CliError } from "../cli/index.ts";

/** gh ran and exited non-zero; `stderr` holds its message. */
export class GhError extends Error {
  readonly status: number;
  readonly stderr: string;

  constructor(args: readonly string[], status: number, stderr: string) {
    super(`gh ${args.join(" ")} exited ${status}: ${stderr.trim()}`);
    this.name = "GhError";
    this.status = status;
    this.stderr = stderr;
  }
}

/**
 * Runs `gh <args>` in `cwd` with `input` on stdin and returns stdout; `executable` is replaced
 * only in tests.
 */
export function gh(
  cwd: string,
  args: readonly string[],
  input?: string,
  executable = "gh",
): string {
  try {
    return execFileSync(executable, args, {
      cwd,
      encoding: "utf8",
      input: input ?? "",
      stdio: ["pipe", "pipe", "pipe"],
      maxBuffer: 64 * 1024 * 1024,
      // gh must not open a pager or prompt: the CLI is called by an agent.
      env: { ...process.env, GH_PROMPT_DISABLED: "1", GH_PAGER: "cat", NO_COLOR: "1" },
    });
  } catch (error) {
    const failure = error as { code?: unknown; status?: unknown; stderr?: unknown };
    if (failure.code === "ENOENT") {
      throw new CliError(
        "env/gh-missing",
        "gh is not on PATH",
        "install the GitHub CLI (https://cli.github.com), run gh auth login, and run the command again",
      );
    }
    if (typeof failure.status === "number") {
      throw new GhError(
        args,
        failure.status,
        typeof failure.stderr === "string" ? failure.stderr : "",
      );
    }
    throw error;
  }
}
