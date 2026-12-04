// `bdk adr index`: writes the ADR index from the frontmatter of the records (ADR-0028).

import { renderIndex } from "../domain/index-table.ts";
import { isAdr } from "../domain/record.ts";
import type { IndexResult } from "../schema/index.ts";
import { readFile, writeFile } from "../store/records.ts";
import { loadAdrs } from "./deps.ts";
import type { AdrDeps } from "./deps.ts";

export function writeIndex(deps: AdrDeps): IndexResult {
  const loaded = loadAdrs(deps);
  const adrs = loaded.records.filter(isAdr);
  const text = renderIndex(adrs, loaded.index);
  const changed = readFile(deps.files, loaded.root, loaded.index) !== text;
  if (changed) writeFile(deps.files, loaded.root, loaded.index, text);
  return {
    file: loaded.index,
    adrs: adrs.length,
    changed,
    skipped: loaded.records
      .filter((record) => !isAdr(record))
      .map((record) => ({
        id: record.id,
        file: record.file,
        problems: "problems" in record ? [...record.problems] : [],
      })),
  };
}
