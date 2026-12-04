// `bdk adr status <adr>`: appends a pull request to the record's `implemented-by`, derives its
// status from the states of its `issues` the caller read from the tracker, and rewrites the index
// (ADR-0028). An agent never sets these statuses by hand.

import { CliError } from "../../shared/cli/index.ts";
import { renderIndex } from "../domain/index-table.ts";
import { isAdr, refNumber, withStatus } from "../domain/record.ts";
import { DERIVED, deriveStatus, issueKey, withPr } from "../domain/status.ts";
import type { StatusResult } from "../schema/status.ts";
import { readFile, writeFile } from "../store/records.ts";
import { loadAdrs } from "./deps.ts";
import type { AdrDeps } from "./deps.ts";

export interface StatusInput {
  readonly adr: string;
  readonly pr?: string | undefined;
  readonly closed: readonly string[];
  readonly open: readonly string[];
}

const HELP = "Run bdk adr status --help.";

export function updateStatus(deps: AdrDeps, input: StatusInput): StatusResult {
  const number = refNumber(input.adr);
  if (number === undefined) {
    throw new CliError("usage/invalid-argument", `${input.adr} names no ADR; write ADR-NNNN`, HELP);
  }
  if ([input.pr, ...input.closed, ...input.open].some((value) => value?.trim() === "")) {
    throw new CliError("usage/invalid-argument", "--pr, --closed and --open take a value", HELP);
  }
  const loaded = loadAdrs(deps);
  const record = loaded.records.find((each) => each.number === number);
  if (record === undefined) {
    throw new CliError(
      "env/adr-missing",
      `no ADR numbered ${String(number)} under ${loaded.dir}`,
      "Pass the ID of a record the index lists.",
    );
  }
  if (!isAdr(record)) {
    throw new CliError(
      "env/adr-invalid",
      `${record.file}: ${record.problems.join("; ")}`,
      "Fix its frontmatter; bdk adr check lists every problem.",
    );
  }
  if (!DERIVED.includes(record.status)) {
    throw new CliError(
      "env/adr-not-accepted",
      `${record.id} is ${record.status}; only an accepted decision gets pull requests and a derived status`,
      "Accept the decision at the design gate first, or leave it as it is.",
    );
  }
  const derived = deriveStatus(record, input.closed, input.open);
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
  writeFile(deps.files, loaded.root, record.file, withStatus(text, derived.status, implementedBy));

  const updated = { ...record, status: derived.status, implementedBy };
  const adrs = loaded.records
    .filter(isAdr)
    .map((each) => (each.number === number ? updated : each));
  writeFile(deps.files, loaded.root, loaded.index, renderIndex(adrs, loaded.index));

  const closed = new Set(input.closed.map(issueKey));
  return {
    id: record.id,
    file: record.file,
    previous: record.status,
    status: derived.status,
    issues: record.issues.map((issue) => ({
      issue,
      state: closed.has(issueKey(issue)) ? ("closed" as const) : ("open" as const),
    })),
    "implemented-by": [...implementedBy],
    index: loaded.index,
  };
}
