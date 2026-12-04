// What the adr slice needs from the OS, and the steps every `bdk adr` command shares: the ADR
// settings from the resolved configuration and the records they point at (ADR-0028).

import { loadConfig } from "../../config/index.ts";
import type { ConfigDeps } from "../../config/index.ts";
import { CliError } from "../../shared/cli/index.ts";
import { isAdr, readAdr, refNumber } from "../domain/record.ts";
import type { Adr, Unreadable } from "../domain/record.ts";
import { readRecords } from "../store/records.ts";
import type { Layout } from "../store/records.ts";

export interface AdrDeps extends ConfigDeps {
  /**
   * The module ids of the project's module map, null when it has none. `main.ts` wires the arch
   * slice's reader here; without it the module check is skipped.
   */
  readonly moduleNames?: (() => readonly string[] | null) | undefined;
  /**
   * The state of each issue, in the order of `refs`. `main.ts` wires the tracker slice's reader
   * here; without it `bdk adr status --issue` cannot read the states of a record's other issues.
   */
  readonly issueStates?: ((refs: readonly string[]) => readonly ("open" | "closed")[]) | undefined;
}

export interface AdrSettings {
  readonly root: string;
  readonly dir: string;
  readonly index: string;
  readonly layout: Layout;
}

export interface Loaded extends AdrSettings {
  readonly records: readonly (Adr | Unreadable)[];
  readonly misplaced: readonly string[];
}

export function adrSettings(deps: ConfigDeps): AdrSettings {
  const config = loadConfig(deps);
  if (config.status === "not-configured") {
    throw new CliError(
      "env/not-configured",
      `BDK is not configured in ${config.root}: missing ${config.missing.join(" and ")}`,
      "Run /bdk:setup.",
    );
  }
  if (config.status === "invalid") {
    const [first] = config.problems;
    throw new CliError(
      "env/config-invalid",
      `the BDK configuration is invalid${first === undefined ? "" : `: ${first.key}: ${first.message} (${first.file})`}`,
      "Run bdk config check.",
    );
  }
  const { dir, index, layout } = config.settings.docs.adr;
  const trimmed = dir.replace(/\/+$/, "");
  return { root: config.root, dir: trimmed, index: index ?? `${trimmed}/README.md`, layout };
}

export function loadAdrs(deps: ConfigDeps): Loaded {
  const settings = adrSettings(deps);
  const found = readRecords(deps.files, settings.root, settings.dir, settings.layout);
  return {
    ...settings,
    records: found.sources.map(readAdr).sort((a, b) => a.number - b.number),
    misplaced: found.misplaced,
  };
}

/** The readable record `ref` names; a usage or environment error otherwise. */
export function findRecord(loaded: Loaded, ref: string, help: string): Adr {
  const number = refNumber(ref);
  if (number === undefined) {
    throw new CliError("usage/invalid-argument", `${ref} names no ADR; write ADR-NNNN`, help);
  }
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
  return record;
}
