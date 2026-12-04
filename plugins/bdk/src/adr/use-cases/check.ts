// `bdk adr check`: the problems of a project's ADRs (ADR-0028), run as a built-in lint item of
// `bdk check prepare` (ADR-0011).

import { checkAdrs } from "../domain/check.ts";
import { renderIndex } from "../domain/index-table.ts";
import { isAdr } from "../domain/record.ts";
import type { CheckResult } from "../schema/check.ts";
import { readFile } from "../store/records.ts";
import { loadAdrs } from "./deps.ts";
import type { AdrDeps } from "./deps.ts";

export function checkProject(deps: AdrDeps): CheckResult {
  const loaded = loadAdrs(deps);
  const modules = deps.moduleNames?.() ?? null;
  const problems = checkAdrs({
    records: loaded.records,
    misplaced: loaded.misplaced,
    index: { file: loaded.index, text: readFile(deps.files, loaded.root, loaded.index) },
    expected: renderIndex(loaded.records.filter(isAdr), loaded.index),
    modules: loaded.layout === "modules" ? modules : null,
  });
  return {
    ok: problems.length === 0,
    dir: loaded.dir,
    adrs: loaded.records.length,
    modules: loaded.layout === "modules" && modules !== null,
    problems: problems.map((problem) => ({ ...problem })),
  };
}
