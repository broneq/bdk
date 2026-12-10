// `bdk adr accept`: the design's publication accepts the records the design proposed and sets the issues
// that implement them (ADR-0028). Accepting an accepted record again only adds issues, so a gate
// that stopped halfway runs again.

import { CliError } from "../../shared/cli/index.ts";
import { renderIndex } from "../domain/index-table.ts";
import { isAdr, withFields } from "../domain/record.ts";
import type { Adr } from "../domain/record.ts";
import { issueKey } from "../domain/status.ts";
import type { AcceptResult } from "../schema/accept.ts";
import { readFile, writeFile } from "../store/records.ts";
import { findRecord, loadAdrs } from "./deps.ts";
import type { AdrDeps } from "./deps.ts";

export interface AcceptInput {
  readonly adrs: readonly string[];
  readonly issues: readonly string[];
}

const HELP = "Run bdk adr accept --help.";

/** `issues` with each of `added` appended that it does not list yet. */
function union(issues: readonly string[], added: readonly string[]): readonly string[] {
  const result = [...issues];
  for (const issue of added) {
    if (!result.some((each) => issueKey(each) === issueKey(issue))) result.push(issue);
  }
  return result;
}

export function acceptAdrs(deps: AdrDeps, input: AcceptInput): AcceptResult {
  if (input.adrs.length === 0) {
    throw new CliError("usage/missing-argument", "name at least one record with --adr", HELP);
  }
  if ([...input.adrs, ...input.issues].some((value) => value.trim() === "")) {
    throw new CliError("usage/invalid-argument", "--adr and --issue take a value", HELP);
  }
  const loaded = loadAdrs(deps);
  const records = input.adrs.map((ref) => findRecord(loaded, ref, HELP));
  const refused = records.filter(
    (each) => each.status !== "proposed" && each.status !== "accepted",
  );
  if (refused.length > 0) {
    throw new CliError(
      "env/adr-not-proposed",
      refused.map((each) => `${each.id} is ${each.status}`).join("; "),
      "Accept only the records the design proposed.",
    );
  }
  const changed = new Map<number, Adr>();
  for (const record of records) {
    const issues = union(record.issues, input.issues);
    const text = readFile(deps.files, loaded.root, record.file) ?? "";
    writeFile(
      deps.files,
      loaded.root,
      record.file,
      withFields(text, { status: "accepted", issues }),
    );
    changed.set(record.number, { ...record, status: "accepted", issues });
  }
  const adrs = loaded.records.filter(isAdr).map((each) => changed.get(each.number) ?? each);
  writeFile(deps.files, loaded.root, loaded.index, renderIndex(adrs, loaded.index));
  return {
    records: records.map((record) => ({
      id: record.id,
      file: record.file,
      previous: record.status,
      status: "accepted" as const,
      issues: [...(changed.get(record.number)?.issues ?? [])],
    })),
    index: loaded.index,
  };
}
