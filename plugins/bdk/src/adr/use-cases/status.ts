// `bdk adr status`: appends a pull request to the `implemented-by` of accepted records, derives
// their status from the states of their `issues` and rewrites the index (ADR-0028). An agent never
// sets these statuses by hand. With `<adr>` the caller passes the states it read; with `--issue`
// the command takes every record that lists the issue closing now and reads the states of their
// other issues from the tracker.

import { CliError } from "../../shared/cli/index.ts";
import { renderIndex } from "../domain/index-table.ts";
import { isAdr, withFields } from "../domain/record.ts";
import type { Adr } from "../domain/record.ts";
import { DERIVED, deriveStatus, issueKey, withPr } from "../domain/status.ts";
import type { StatusRecord, StatusResult } from "../schema/status.ts";
import { readFile, writeFile } from "../store/records.ts";
import { findRecord, loadAdrs } from "./deps.ts";
import type { AdrDeps, Loaded } from "./deps.ts";

export interface StatusInput {
  readonly adr?: string | undefined;
  readonly issue?: string | undefined;
  readonly pr?: string | undefined;
  readonly closed: readonly string[];
  readonly open: readonly string[];
}

const HELP = "Run bdk adr status --help.";

interface Update {
  readonly record: Adr;
  readonly closed: readonly string[];
  readonly open: readonly string[];
}

export function updateStatus(deps: AdrDeps, input: StatusInput): StatusResult {
  checkInput(input);
  const loaded = loadAdrs(deps);
  const updates =
    input.issue === undefined
      ? [byRecord(loaded, input.adr ?? "", input.closed, input.open)]
      : byIssue(deps, loaded, input.issue);
  return apply(deps, loaded, updates, input);
}

function checkInput(input: StatusInput): void {
  if ([input.adr, input.issue, input.pr, ...input.closed, ...input.open].some(blank)) {
    throw new CliError(
      "usage/invalid-argument",
      "<adr>, --issue, --pr, --closed and --open take a value",
      HELP,
    );
  }
  if ((input.adr === undefined) === (input.issue === undefined)) {
    throw new CliError(
      "usage/invalid-argument",
      "name one record, or one issue with --issue",
      HELP,
    );
  }
  if (input.issue !== undefined && input.closed.length + input.open.length > 0) {
    throw new CliError(
      "usage/invalid-argument",
      "--closed and --open go with <adr>; with --issue the tracker gives the states",
      HELP,
    );
  }
}

function blank(value: string | undefined): boolean {
  return value?.trim() === "";
}

/** The record `<adr>` names, with the states the caller passed. */
function byRecord(
  loaded: Loaded,
  adr: string,
  closed: readonly string[],
  open: readonly string[],
): Update {
  const record = findRecord(loaded, adr, HELP);
  if (!DERIVED.includes(record.status)) {
    throw new CliError(
      "env/adr-not-accepted",
      `${record.id} is ${record.status}; only an accepted decision gets pull requests and a derived status`,
      "Accept the decision when the design is published first, or leave it as it is.",
    );
  }
  return { record, closed, open };
}

/**
 * Every accepted record that lists `issue`, with `issue` closed and the states of its other issues
 * read from the tracker in one call. Superseded, deprecated and proposed records are left.
 */
function byIssue(deps: AdrDeps, loaded: Loaded, issue: string): readonly Update[] {
  const key = issueKey(issue);
  const records = loaded.records
    .filter(isAdr)
    .filter((record) => DERIVED.includes(record.status))
    .filter((record) => record.issues.some((each) => issueKey(each) === key));
  const others = [
    ...new Map(
      records
        .flatMap((record) => record.issues)
        .filter((each) => issueKey(each) !== key)
        .map((each) => [issueKey(each), each] as const),
    ).values(),
  ];
  const closed = new Set(others.length === 0 ? [] : closedOf(deps, others));
  return records.map((record) => {
    const rest = record.issues.filter((each) => issueKey(each) !== key);
    return {
      record,
      closed: [issue, ...rest.filter((each) => closed.has(issueKey(each)))],
      open: rest.filter((each) => !closed.has(issueKey(each))),
    };
  });
}

/** The keys of the closed issues among `refs`, read from the tracker. */
function closedOf(deps: AdrDeps, refs: readonly string[]): readonly string[] {
  if (deps.issueStates === undefined) {
    throw new CliError(
      "env/no-tracker",
      "the issues of the records need their states, and no tracker is wired to read them",
      "Pass each record with <adr>, --closed and --open.",
    );
  }
  const states = deps.issueStates(refs);
  return refs.filter((_, i) => states[i] === "closed").map(issueKey);
}

function apply(
  deps: AdrDeps,
  loaded: Loaded,
  updates: readonly Update[],
  input: StatusInput,
): StatusResult {
  const records: StatusRecord[] = [];
  const changed = new Map<number, Adr>();
  for (const { record, closed, open } of updates) {
    const derived = deriveStatus(record, closed, open);
    if (!derived.ok) {
      const parts = [
        ...(derived.missing.length > 0
          ? [
              `no state for ${derived.missing.join(", ")}; pass each issue of the record with --closed or --open`,
            ]
          : []),
        ...(derived.unknown.length > 0
          ? [`${derived.unknown.join(", ")} is not in the record's issues`]
          : []),
      ];
      throw new CliError("usage/invalid-argument", `${record.id}: ${parts.join("; ")}`, HELP);
    }
    const implementedBy = withPr(record.implementedBy, input.pr);
    const text = readFile(deps.files, loaded.root, record.file) ?? "";
    writeFile(
      deps.files,
      loaded.root,
      record.file,
      withFields(text, { status: derived.status, implementedBy }),
    );
    changed.set(record.number, { ...record, status: derived.status, implementedBy });
    const closedKeys = new Set(closed.map(issueKey));
    records.push({
      id: record.id,
      file: record.file,
      previous: record.status,
      status: derived.status,
      issues: record.issues.map((each) => ({
        issue: each,
        state: closedKeys.has(issueKey(each)) ? ("closed" as const) : ("open" as const),
      })),
      "implemented-by": [...implementedBy],
    });
  }
  if (changed.size > 0) {
    const adrs = loaded.records.filter(isAdr).map((each) => changed.get(each.number) ?? each);
    writeFile(deps.files, loaded.root, loaded.index, renderIndex(adrs, loaded.index));
  }
  return {
    issue: input.issue ?? null,
    records,
    index: loaded.index,
    written: changed.size > 0,
  };
}
