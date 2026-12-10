// The local copy of the change's issue (`docs/bdk/concepts/tracker-specs.md`):
// `.bdk/runs/<id>/issue.md` holds the body the run edits, `issue.json` what the tracker held when
// it was last read or written, its body included, the base a later write is compared against.

import { join, resolve } from "node:path";
import { z } from "zod";

import { CliError } from "../../shared/cli/index.ts";
import type { Files } from "../../shared/fs/index.ts";
import type { Issue } from "../domain/github.ts";

export const RUNS_DIR = ".bdk/runs";

/** A run id is joined into paths: no dots, no separators. */
const RUN_ID = /^[a-z0-9][a-z0-9-]*$/;

const state = z.enum(["open", "closed"]);
const linked = z.object({
  id: z.string(),
  ref: z.string(),
  title: z.string(),
  state,
  url: z.string(),
});

const localFile = z.object({
  version: z.literal(1),
  tracker: z.literal("github"),
  ...linked.shape,
  body: z.string(),
  parent: linked.extend({ subIssues: z.array(z.object({ ref: z.string(), state })) }).nullable(),
  subIssues: z.array(linked.extend({ blockedBy: z.array(z.string()) })),
  blockedBy: z.array(linked),
  comments: z.array(
    z.object({
      author: z.string().nullable(),
      createdAt: z.string(),
      url: z.string(),
      body: z.string(),
    }),
  ),
});

const issueFields = localFile.omit({ version: true, tracker: true });

export interface LocalCopy {
  /** What the tracker held at the last read or write. */
  readonly issue: Issue;
  /** The body in `issue.md`, as the run left it. */
  readonly body: string;
}

export interface RunPaths {
  /** Relative to the project root, for messages and results. */
  readonly body: string;
  readonly meta: string;
}

export function runPaths(run: string): RunPaths {
  if (!RUN_ID.test(run)) {
    throw new CliError(
      "usage/invalid-argument",
      `--run must match ${RUN_ID.source}, not ${run}`,
      "Pass the run's directory name under .bdk/runs/.",
    );
  }
  return { body: join(RUNS_DIR, run, "issue.md"), meta: join(RUNS_DIR, run, "issue.json") };
}

/** `source/issue.md` of a run, relative to the project root. */
export function sourcePath(run: string): string {
  return join(RUNS_DIR, run, "source", "issue.md");
}

/**
 * Writes the source once: a later fetch leaves it as the Change started, so the acceptance
 * criteria are always checked against what was first asked. True when it wrote the file.
 */
export function writeSource(files: Files, root: string, path: string, text: string): boolean {
  if (files.readText(join(root, path)) !== undefined) return false;
  files.writeText(join(root, path), text);
  return true;
}

export function writeLocal(files: Files, root: string, paths: RunPaths, issue: Issue): void {
  const meta = { version: 1, tracker: "github", ...issue };
  files.writeText(join(root, paths.meta), `${JSON.stringify(meta, null, 2)}\n`);
  files.writeText(join(root, paths.body), issue.body);
}

/** Updates only `issue.json`: the run's edits in `issue.md` stay as they are. */
export function writeMeta(files: Files, root: string, paths: RunPaths, issue: Issue): void {
  const meta = { version: 1, tracker: "github", ...issue };
  files.writeText(join(root, paths.meta), `${JSON.stringify(meta, null, 2)}\n`);
}

export function readLocal(files: Files, root: string, paths: RunPaths): LocalCopy {
  const metaText = files.readText(join(root, paths.meta));
  const body = files.readText(join(root, paths.body));
  if (metaText === undefined || body === undefined) {
    throw new CliError(
      "env/no-local-copy",
      `no local copy of the issue: ${metaText === undefined ? paths.meta : paths.body} is missing`,
      "Fetch the issue first: bdk tracker fetch <issue> --run <id>.",
    );
  }
  let value: unknown;
  try {
    value = JSON.parse(metaText);
  } catch (error) {
    const why = error instanceof Error ? error.message : String(error);
    throw new CliError(
      "env/invalid-local-copy",
      `${paths.meta} is not valid JSON: ${why}`,
      "bdk tracker writes this file; fetch the issue again.",
    );
  }
  const parsed = localFile.safeParse(value);
  if (!parsed.success) {
    const [issue] = parsed.error.issues;
    const key = issue?.path.map(String).join(".") ?? "";
    throw new CliError(
      "env/invalid-local-copy",
      `${paths.meta}: ${key === "" ? "(root)" : key}: ${issue?.message ?? "invalid"}`,
      "bdk tracker writes this file; fetch the issue again.",
    );
  }
  // Zod drops the keys a schema does not name: the file's own fields leave the issue.
  return { issue: issueFields.parse(parsed.data), body };
}

/** A text file the caller names, relative to the working directory. */
export function readInput(files: Files, cwd: string, flag: string, path: string): string {
  const text = files.readText(resolve(cwd, path));
  if (text === undefined) {
    throw new CliError(
      "usage/missing-file",
      `${flag} ${path}: no such file`,
      "Write the file first.",
    );
  }
  return text;
}
