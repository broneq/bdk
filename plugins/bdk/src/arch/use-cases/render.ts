// `bdk arch render` (ADR-0028): writes the diagrams the module map generates into their regions
// of the architecture doc. An invalid map is the answer, and nothing is written.

import { CliError } from "../../shared/cli/index.ts";
import { regionTexts, REGIONS, writeRegions } from "../domain/diagrams.ts";
import type { RenderResult } from "../schema/render.ts";
import { writeDoc } from "../store/doc.ts";
import { loadDoc } from "./deps.ts";
import type { ArchDeps } from "./deps.ts";

export function renderArch(deps: ArchDeps): RenderResult {
  const doc = loadDoc(deps);
  if (doc.status === "no-doc") {
    throw new CliError(
      "env/architecture-missing",
      `the architecture doc ${doc.file} does not exist`,
      "Write it with a yaml bdk-architecture block, or set docs.architecture to where it is.",
    );
  }
  if (doc.status === "no-map") {
    throw new CliError(
      "env/map-missing",
      `the architecture doc ${doc.file} holds no yaml bdk-architecture block`,
      "Add the module map to it as a yaml bdk-architecture block.",
    );
  }
  if (doc.status === "invalid") {
    return { ok: false, file: doc.file, regions: [], problems: [...doc.faults] };
  }
  const { doc: text, changes } = writeRegions(doc.text, regionTexts(doc.map));
  if (text !== doc.text) writeDoc(deps.files, doc.root, doc.file, text);
  return {
    ok: true,
    file: doc.file,
    regions: REGIONS.map((name) => ({ name, change: changes[name] })),
    problems: [],
  };
}
