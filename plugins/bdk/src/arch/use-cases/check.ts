// `bdk arch check` (ADR-0028): every module path exists, every source directory belongs to a
// module, and the diagrams of the doc are the ones the map generates. Language-agnostic: it reads
// directories, never imports; the stack's own tool checks those through `bdk check`.

import { belongs, isExcluded, sourcesOf } from "../domain/coverage.ts";
import { readRegions, regionTexts, REGIONS } from "../domain/diagrams.ts";
import type { ModuleMap } from "../domain/map.ts";
import type { CheckResult, Problem } from "../schema/check.ts";
import { isDirectory, matchDirs } from "../store/tree.ts";
import { loadDoc } from "./deps.ts";
import type { ArchDeps } from "./deps.ts";

function pathProblems(deps: ArchDeps, root: string, map: ModuleMap): Problem[] {
  return map.modules
    .filter((each) => !isDirectory(deps.files, root, each.path))
    .map((each) => ({
      check: "path" as const,
      subject: each.id,
      message: `module ${each.id}: ${each.path} is no directory`,
    }));
}

function unmappedProblems(deps: ArchDeps, root: string, map: ModuleMap): Problem[] {
  const { include, exclude } = sourcesOf(map);
  const dirs = new Set(include.flatMap((glob) => matchDirs(deps.files, root, glob)));
  return [...dirs]
    .sort()
    .filter((dir) => !isExcluded(dir, exclude) && !belongs(dir, map))
    .map((dir) => ({
      check: "unmapped" as const,
      subject: dir,
      message: `${dir} belongs to no module; add it to the module map or leave it out with !${dir} in sources`,
    }));
}

function diagramProblems(text: string, map: ModuleMap): Problem[] {
  const expected = regionTexts(map);
  const found = readRegions(text);
  return REGIONS.flatMap((region): Problem[] => {
    const actual = found[region];
    if (actual === expected[region] || (actual === null && expected[region] === "")) return [];
    return [
      {
        check: "diagram",
        subject: region,
        message:
          actual === null
            ? `the ${region} diagram is missing; run bdk arch render`
            : `the ${region} diagram does not match the map; run bdk arch render`,
      },
    ];
  });
}

export function checkArch(deps: ArchDeps): CheckResult {
  const doc = loadDoc(deps);
  if (doc.status === "no-doc" || doc.status === "no-map") {
    return { ok: true, status: doc.status, file: doc.file, modules: 0, problems: [] };
  }
  if (doc.status === "invalid") {
    return {
      ok: false,
      status: "checked",
      file: doc.file,
      modules: 0,
      problems: doc.faults.map((message) => ({ check: "map", subject: null, message })),
    };
  }
  const { map, root } = doc;
  const problems = [
    ...pathProblems(deps, root, map),
    ...unmappedProblems(deps, root, map),
    ...diagramProblems(doc.text, map),
  ];
  return {
    ok: problems.length === 0,
    status: "checked",
    file: doc.file,
    modules: map.modules.length,
    problems,
  };
}
