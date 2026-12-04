// The module ids of the module map, for another slice (ADR-0028: the ADRs of one module live in
// `docs/adr/<module>/`). No command of its own.

import { CliError } from "../../shared/cli/index.ts";
import { loadDoc } from "./deps.ts";
import type { ArchDeps } from "./deps.ts";

/** The module ids in map order; null when there is no architecture doc or it holds no map. */
export function moduleNames(deps: ArchDeps): readonly string[] | null {
  const doc = loadDoc(deps);
  if (doc.status === "no-doc" || doc.status === "no-map") return null;
  if (doc.status === "invalid") {
    throw new CliError(
      "env/map-invalid",
      `the module map in ${doc.file} is invalid: ${doc.faults[0] ?? ""}`,
      "Run bdk arch check.",
    );
  }
  return doc.map.modules.map((each) => each.id);
}
