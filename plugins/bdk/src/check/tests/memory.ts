// An in-memory file system, a fake git, a fake shell and a fake clock for the check slice tests.

import type { Entry, Files } from "../../shared/fs/index.ts";
import { GitError } from "../../shared/git/index.ts";
import type { Shell, ShellOptions, ShellOutcome } from "../../shared/shell/index.ts";

export const ROOT = "/work/app";
export const RUN = ".bdk/runs/v3-1-x";

/** A file system of `path -> text`; directories are implied by the paths. */
export function memory(initial: Record<string, string>): Files & {
  readonly data: Map<string, string>;
} {
  const data = new Map(Object.entries(initial));
  return {
    data,
    readText: (path) => data.get(path),
    list(dir) {
      const entries = new Map<string, Entry>();
      for (const path of data.keys()) {
        if (!path.startsWith(`${dir}/`)) continue;
        const [name = "", ...rest] = path.slice(dir.length + 1).split("/");
        entries.set(name, { name, dir: rest.length > 0 });
      }
      if (entries.size === 0) return undefined;
      return [...entries.values()].sort((a, b) => (a.name < b.name ? -1 : 1));
    },
    writeText: (path, text) => data.set(path, text),
    appendText: (path, text) => data.set(path, (data.get(path) ?? "") + text),
    remove: (path) => data.delete(path),
  };
}

/** A git that answers by its arguments joined with spaces; an unscripted call exits 128. */
export function fakeGit(answers: Readonly<Record<string, string>>): ((
  cwd: string,
  args: readonly string[],
) => string) & {
  readonly calls: { readonly cwd: string; readonly args: readonly string[] }[];
} {
  const calls: { readonly cwd: string; readonly args: readonly string[] }[] = [];
  const git = (cwd: string, args: readonly string[]): string => {
    calls.push({ cwd, args });
    const answer = answers[args.join(" ")];
    if (answer === undefined) throw new GitError(args, 128, "fatal: scripted failure");
    return answer;
  };
  return Object.assign(git, { calls });
}

/** A shell for the tests of prepare and record, which never run a line. */
export const noShell: Shell = () => Promise.reject(new Error("no line runs here"));

/** A clock the fake shell moves forward by the time each line takes. */
export function fakeClock(): (() => number) & { advance: (ms: number) => void } {
  let at = 1_000_000;
  return Object.assign(() => at, {
    advance: (ms: number) => {
      at += ms;
    },
  });
}

/** What a line of the fake shell does: the output it writes, how it ends, how long it takes. */
export interface Scripted {
  readonly output?: string;
  readonly outcome: ShellOutcome;
  readonly ms?: number;
}

/**
 * A shell that answers each line by the first key of `script` the line starts with: writes the
 * output into the file the line redirects to (relative to `root`) and moves the clock. A line it
 * was not scripted for exits 127, as a shell does for a missing command.
 */
export function fakeShell(
  files: Files,
  clock: ReturnType<typeof fakeClock>,
  root: string,
  script: Readonly<Record<string, Scripted>>,
): Shell & { readonly calls: { readonly line: string; readonly options: ShellOptions }[] } {
  const calls: { readonly line: string; readonly options: ShellOptions }[] = [];
  const shell: Shell = (line, options) => {
    calls.push({ line, options });
    const key = Object.keys(script).find((prefix) => line.startsWith(prefix));
    const answer: Scripted = (key === undefined ? undefined : script[key]) ?? {
      outcome: { kind: "exit", code: 127 },
    };
    const target = / > (\S+) 2>&1$/.exec(line)?.[1];
    if (target !== undefined) files.writeText(`${root}/${target}`, answer.output ?? "");
    const ms = answer.outcome.kind === "timeout" ? options.timeout : (answer.ms ?? 0);
    clock.advance(ms);
    return Promise.resolve(answer.outcome);
  };
  return Object.assign(shell, { calls });
}
