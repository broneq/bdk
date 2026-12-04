// Runs the plugin's eval suite with the Claude Code version pinned in the root package.json
// (CONTRIBUTING.md, "Evals"). Run as `node evals/run.ts [claude plugin eval args]`
// from the `eval` script, after `build.ts`.
//
// `pnpm run` puts the workspace `node_modules/.bin` directories first on PATH, and a run inherits
// them. A pnpm shim there points into `node_modules/.pnpm/`, which the run's sandbox cannot read
// under the home directory, so a case calling a tool through such a shim would fail. The run gets
// PATH without them and finds the global tools instead.
//
// The sandbox also denies reads under /Users except the directories on PATH, so the shell
// prefix of the `git` host workaround (CLAUDE_CODE_SHELL_PREFIX) is unreadable in a run unless
// its directory is on PATH; the run gets that directory first.
//
// npm checks for its own update on any command whose cache holds no recent check, as under the
// clean HOME of the README's host limits. The sandbox denies that request and reports it in the
// command's output although the command worked, so the run gets the check off.
import { spawnSync } from "node:child_process";
import { delimiter, dirname, isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(import.meta.dirname, "..");
const CLAUDE = join(ROOT, "..", "..", "node_modules", ".bin", "claude");

/**
 * PATH without any `node_modules/.bin` directory, every other entry kept in its order, and the
 * directory of an absolute shell prefix first (once).
 */
export function runPath(path: string, shellPrefix?: string): string {
  const entries = path
    .split(delimiter)
    .filter((entry) => !/(^|[\\/])node_modules[\\/]\.bin[\\/]?$/.test(entry));
  if (shellPrefix === undefined || !isAbsolute(shellPrefix)) return entries.join(delimiter);
  const prefixDir = dirname(shellPrefix);
  return [prefixDir, ...entries.filter((entry) => entry !== prefixDir)].join(delimiter);
}

/** The environment of a run: the caller's, with `runPath` and npm's update check off. */
export function runEnv(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  return {
    ...env,
    PATH: runPath(env.PATH ?? "", env.CLAUDE_CODE_SHELL_PREFIX),
    npm_config_update_notifier: "false",
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const env = runEnv(process.env);
  const { status, error } = spawnSync(
    CLAUDE,
    ["plugin", "eval", ".", "--scaffold", ...process.argv.slice(2)],
    { cwd: ROOT, stdio: "inherit", env },
  );
  if (error !== undefined) throw error;
  process.exit(status ?? 1);
}
