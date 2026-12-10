// The files `bdk run status` reads (`docs/bdk/concepts/run-state.md`): the schemas of
// `state.json` and the frontmatter of the gate files and verifier reports, and the snapshot of a
// Change's run directory. Read only.

import { join } from "node:path";
import { z } from "zod";

import { CliError } from "../../shared/cli/index.ts";
import { readFrontmatter } from "../../shared/frontmatter/index.ts";
import type { Entry, Files } from "../../shared/fs/index.ts";
import { staleBy } from "../domain/inputs.ts";
import type { Input, InputKind } from "../domain/inputs.ts";
import { mergeParts, PART_STATUSES, sections } from "../domain/status.ts";
import type { ChangeSnapshot, Gate, Part, Report, Round, Wave } from "../domain/status.ts";
import { currentInput, inputSchema, RUNS_DIR } from "./inputs.ts";

export { RUNS_DIR };

/** A name is joined into paths: lower case, no dots, no separators. */
const changeName = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, "must match ^[a-z0-9][a-z0-9-]*$");

const stateFile = z.object({
  version: z.literal(1),
  parts: z.record(
    z.string().regex(/^\d{2}$/, "a part id has two digits"),
    z.object({
      status: z.enum(PART_STATUSES),
      attempts: z.number().int().nonnegative(),
      reason: z.string().optional(),
    }),
  ),
  waves: z
    .record(
      z.string().regex(/^[1-9]\d*$/, "a wave number is a decimal integer from 1"),
      z.object({
        base: z.string().min(1),
        status: z.enum(PART_STATUSES),
        reason: z.string().optional(),
      }),
    )
    .optional(),
});

/** The frontmatter of a verifier report: `verify-N.md`, `spec-conformance.md`. */
const reportFile = z.strictObject({
  verdict: z.enum(["pass", "fail"]),
  closed: z.array(z.string().regex(/^[MS][1-9]\d*$/, "an ID is M<n> or S<n>")).optional(),
  input: inputSchema.optional(),
});

/** The frontmatter of a gate file: `design/gate.md`, `debug/gate.md`. It is written on approval only. */
const gateFile = z.strictObject({
  gate: z.literal("approved"),
  by: z.string().min(1),
  report: z.string().min(1).optional(),
  scope_log: z.string().min(1).optional(),
  parent: changeName.optional(),
  diagnosis: z.string().min(1).optional(),
  input: inputSchema.optional(),
});

/**
 * The frontmatter of `design/light.md`: propose chose the design, or the parent's design gate for
 * a sub-issue with a design of its own, which names the parent whose key decisions bind it
 * (ADR-0032).
 */
const lightFile = z.strictObject({
  design: z.enum(["light", "full"]),
  by: z.string().min(1),
  parent: changeName.optional(),
});

/** `design/light.md` says `design: light`; a design turned full writes `design: full` over it. */
function light(files: Files, cwd: string, change: string): boolean {
  const name = join(RUNS_DIR, change, "design", "light.md");
  const text = files.readText(join(cwd, name));
  return text !== undefined && parseFrontmatter(lightFile, name, text).design === "light";
}

function invalid(file: string, why: string): CliError {
  return new CliError("env/invalid-run-state", `${file}${why}`, `Fix ${file}; its writer owns it.`);
}

function parse<T>(schema: z.ZodType<T>, file: string, text: string): T {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    const why = error instanceof Error ? error.message : String(error);
    throw invalid(file, ` is not valid JSON: ${why}`);
  }
  return check(schema, file, value);
}

/** The `---` frontmatter of a Markdown run file, checked against its schema. */
function parseFrontmatter<T>(schema: z.ZodType<T>, file: string, text: string): T {
  const read = readFrontmatter(text);
  if ("fault" in read) {
    switch (read.fault) {
      case "missing":
        throw invalid(file, " has no --- frontmatter block at its top");
      case "yaml":
        throw invalid(file, ` has frontmatter that is not valid YAML: ${read.message}`);
      case "not-mapping":
        throw invalid(file, " has frontmatter that is not a mapping of keys");
    }
  }
  return check(schema, file, read.data);
}

function check<T>(schema: z.ZodType<T>, file: string, value: unknown): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const [issue] = result.error.issues;
  const key = issue?.path.map(String).join(".") ?? "";
  throw invalid(file, `: ${key === "" ? "(root)" : key}: ${issue?.message ?? "invalid"}`);
}

/** The numbers N of the entries named by `pattern`, ascending; N is written without leading zeros. */
function numbered(entries: readonly Entry[] | undefined, pattern: RegExp, dir: boolean): number[] {
  return (entries ?? [])
    .filter((entry) => entry.dir === dir)
    .flatMap((entry) => {
      const match = pattern.exec(entry.name);
      return match?.[1] === undefined ? [] : [Number(match[1])];
    })
    .sort((a, b) => a - b);
}

function has(entries: readonly Entry[] | undefined, name: string, dir = false): boolean {
  return (entries ?? []).some((entry) => entry.name === name && entry.dir === dir);
}

/** Whether the verifier report `file` (relative to `cwd`) passes; undefined when it is missing. */
function verdict(files: Files, cwd: string, file: string): boolean | undefined {
  const text = files.readText(join(cwd, file));
  if (text === undefined) return undefined;
  return parseFrontmatter(reportFile, file, text).verdict === "pass";
}

/** Why a recorded input is stale against the run directory now; null without a recorded input. */
function staleness(
  files: Files,
  cwd: string,
  change: string,
  kind: InputKind,
  input: Input | undefined,
): string | null {
  return input === undefined ? null : staleBy(input, currentInput(files, cwd, change, kind));
}

/** The approving gate file of a Change, run-directory-relative; a gate file always approves. */
function gate(files: Files, cwd: string, change: string): Gate | undefined {
  // The gate of a light design approves the plan too: its input is the plan's.
  const kind = light(files, cwd, change) ? "plan" : "design";
  const gates = ["design", "debug"].flatMap((stage): Gate[] => {
    const file = join(stage, "gate.md");
    const name = join(RUNS_DIR, change, file);
    const text = files.readText(join(cwd, name));
    if (text === undefined) return [];
    const { input } = parseFrontmatter(gateFile, name, text);
    return [{ file, stale: staleness(files, cwd, change, kind, input) }];
  });
  return gates[0];
}

function lastReport(
  files: Files,
  cwd: string,
  change: string,
  kind: InputKind,
): Report | undefined {
  const dir = join(RUNS_DIR, change, kind);
  const last = numbered(files.list(join(cwd, dir)), /^verify-([1-9]\d*)\.md$/, false).at(-1);
  if (last === undefined) return undefined;
  const name = `verify-${String(last)}.md`;
  const file = join(dir, name);
  const text = files.readText(join(cwd, file));
  if (text === undefined) return undefined;
  const report = parseFrontmatter(reportFile, file, text);
  return {
    name,
    pass: report.verdict === "pass",
    stale: staleness(files, cwd, change, kind, report.input),
  };
}

/**
 * What the files of a Change say, but the findings: the store does not fold the log, the use
 * case asks the `findings` slice to. `lastLog` is the last round's log, relative to the root.
 */
export type ChangeFiles = Omit<ChangeSnapshot, "lastRound"> & {
  readonly lastLog: string | undefined;
};

function changeFiles(files: Files, cwd: string, change: string): ChangeFiles {
  const runDir = join(RUNS_DIR, change);
  const at = (...path: string[]): string => join(cwd, runDir, ...path);

  const planIds = (files.list(at("plan", "parts")) ?? [])
    .filter((entry) => !entry.dir)
    .flatMap((entry) => /^(\d{2})\.md$/.exec(entry.name)?.[1] ?? []);

  const stateName = join(runDir, "state.json");
  const stateText = files.readText(join(cwd, stateName));
  const state = stateText === undefined ? undefined : parse(stateFile, stateName, stateText);
  const states: Part[] = Object.entries(state?.parts ?? {}).map(([id, part]) => ({
    id,
    status: part.status,
    attempts: part.attempts,
    reason: part.reason ?? null,
  }));
  const waves: Wave[] = Object.entries(state?.waves ?? {})
    .map(([n, wave]) => ({ n: Number(n), status: wave.status }))
    .sort((a, b) => a.n - b.n);

  const reviewDir = at("review");
  const rounds: Round[] = numbered(files.list(reviewDir), /^round-([1-9]\d*)$/, true).map((n) => ({
    n,
    report: has(files.list(join(reviewDir, `round-${String(n)}`)), "review.md"),
  }));
  const last = rounds.at(-1);
  const lastLog =
    last === undefined
      ? undefined
      : join(runDir, "review", `round-${String(last.n)}`, "findings.jsonl");

  const close = at("close");
  const issueText = files.readText(at("issue.md"));
  const heads = issueText === undefined ? undefined : sections(issueText);
  const design = files.list(at("design"));
  return {
    issue:
      heads === undefined
        ? undefined
        : {
            proposal: heads.has("proposal"),
            scenarios: heads.has("acceptance scenarios"),
            decisions: heads.has("key decisions"),
          },
    // A bug fix Change is approved at the fix gate of /bdk:debug instead of the design gate.
    gate: gate(files, cwd, change),
    split: has(design, "split.json"),
    light: light(files, cwd, change),
    planParts: planIds.length,
    designVerify: lastReport(files, cwd, change, "design"),
    planVerify: lastReport(files, cwd, change, "plan"),
    parts: mergeParts(planIds, states),
    waves,
    rounds,
    lastLog,
    specConformance: verdict(files, cwd, join(runDir, "close", "spec-conformance.md")),
    pr: has(files.list(close), "pr.md"),
  };
}

/** Checks a Change name given on the command line; it is joined into paths. */
function checkChangeName(change: string): string {
  const result = changeName.safeParse(change);
  if (result.success) return result.data;
  throw new CliError(
    "usage/invalid-argument",
    `${change}: a Change name must match ^[a-z0-9][a-z0-9-]*$`,
    "Name the directory of the Change under .bdk/runs/.",
  );
}

/** The checked name of a Change whose run directory exists. */
export function existingChange(files: Files, cwd: string, change: string): string {
  const name = checkChangeName(change);
  if (files.list(join(cwd, RUNS_DIR, name)) !== undefined) return name;
  throw new CliError(
    "env/no-change",
    `no Change: ${join(RUNS_DIR, name)}/ is missing`,
    "Start the Change with /bdk:propose.",
  );
}

/** The files of one Change whose run directory exists. */
export function readChange(files: Files, cwd: string, change: string): ChangeFiles {
  return changeFiles(files, cwd, existingChange(files, cwd, change));
}

/**
 * The Change a call without one names: the only directory under `.bdk/runs/` holding an
 * `issue.md`, a pull request review (`pr-<N>/`) and the manual review (`manual/`) aside.
 */
export function onlyChange(files: Files, cwd: string): string {
  const found = (files.list(join(cwd, RUNS_DIR)) ?? [])
    .filter((entry) => entry.dir && entry.name !== "manual" && !/^pr-\d+$/.test(entry.name))
    .filter((entry) => changeName.safeParse(entry.name).success)
    .filter((entry) => files.readText(join(cwd, RUNS_DIR, entry.name, "issue.md")) !== undefined)
    .map((entry) => entry.name);
  const [only] = found;
  if (only !== undefined && found.length === 1) return only;
  if (only === undefined)
    throw new CliError(
      "env/no-change",
      `no Change: no directory under ${RUNS_DIR}/ holds an issue.md`,
      "Start a Change with /bdk:propose.",
    );
  throw new CliError(
    "usage/missing-argument",
    `name the Change: ${RUNS_DIR}/ holds ${found.join(", ")}`,
    "Run bdk run status <change>.",
  );
}
