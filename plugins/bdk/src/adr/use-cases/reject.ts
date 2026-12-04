// `bdk adr reject`: a record the design proposed and the user rejected is deleted (ADR-0028);
// only a proposed record, so a decision in force is never lost this way.

import { CliError } from "../../shared/cli/index.ts";
import { renderIndex } from "../domain/index-table.ts";
import { isAdr } from "../domain/record.ts";
import type { RejectResult } from "../schema/reject.ts";
import { removeFile, writeFile } from "../store/records.ts";
import { findRecord, loadAdrs } from "./deps.ts";
import type { AdrDeps } from "./deps.ts";

const HELP = "Run bdk adr reject --help.";

export function rejectAdrs(
  deps: AdrDeps,
  input: { readonly adrs: readonly string[] },
): RejectResult {
  if (input.adrs.length === 0) {
    throw new CliError("usage/missing-argument", "name at least one record with --adr", HELP);
  }
  const loaded = loadAdrs(deps);
  const records = input.adrs.map((ref) => findRecord(loaded, ref, HELP));
  const refused = records.filter((each) => each.status !== "proposed");
  if (refused.length > 0) {
    throw new CliError(
      "env/adr-not-proposed",
      refused.map((each) => `${each.id} is ${each.status}`).join("; "),
      "Only a proposed record is rejected; supersede or deprecate a decision in force with /bdk:adr.",
    );
  }
  const removed = new Set(records.map((each) => each.number));
  for (const record of records) removeFile(deps.files, loaded.root, record.file);
  const adrs = loaded.records.filter(isAdr).filter((each) => !removed.has(each.number));
  writeFile(deps.files, loaded.root, loaded.index, renderIndex(adrs, loaded.index));
  return {
    removed: records.map((record) => ({ id: record.id, file: record.file })),
    index: loaded.index,
  };
}
