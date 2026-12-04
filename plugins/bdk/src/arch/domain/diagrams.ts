// The C4 diagrams generated from the module map (ADR-0028): level 1 (context), level 2
// (containers) and the module map, as Mermaid flowcharts laid out by ELK in the colours of the
// `bdk-craft` mermaid-drawer standard. Each goes into its region of the architecture doc, between
// two markers, so `bdk arch render` rewrites only the regions and `bdk arch check` compares them.

import type { Element, ModuleMap, Use } from "./map.ts";

export const REGIONS = ["context", "containers", "modules"] as const;
export type Region = (typeof REGIONS)[number];

/** The heading `bdk arch render` writes above a region it appends to the doc. */
const HEADINGS: Readonly<Record<Region, string>> = {
  context: "## System context",
  containers: "## Containers",
  modules: "## Modules",
};

/** Mid-tone fills with white labels, legible in light and dark themes (mermaid-drawer, step 5). */
const CLASSES = {
  person: "fill:#5f4b8b,stroke:#9b8bc4,color:#ffffff",
  system: "fill:#3b6ea5,stroke:#7fa8d0,color:#ffffff",
  ext: "fill:#5a6472,stroke:#98a2b3,color:#ffffff",
} as const;
type Class = keyof typeof CLASSES;

const BOUNDARY = "fill:transparent,stroke:#8b93a1,stroke-dasharray:4 3";

/** Text inside a quoted Mermaid label, with the characters Mermaid would read written as entities. */
function label(value: string): string {
  return value
    .replaceAll("&", "#amp;")
    .replaceAll('"', "#quot;")
    .replaceAll("<", "#lt;")
    .replaceAll(">", "#gt;");
}

/** A map id as a Mermaid node id: prefixed, so no id is a Mermaid keyword such as `end`. */
const node = (id: string): string => `n_${id.replaceAll("-", "_")}`;
const boundary = (id: string): string => `b_${id.replaceAll("-", "_")}`;

interface Diagram {
  readonly lines: string[];
  readonly classes: Set<Class>;
  readonly boundaries: string[];
}

function start(): Diagram {
  return { lines: [], classes: new Set(), boundaries: [] };
}

function box(diagram: Diagram, indent: string, id: string, text: string, cls: Class): void {
  diagram.classes.add(cls);
  diagram.lines.push(`${indent}${node(id)}["${text}"]:::${cls}`);
}

/** The edges in their first order, one per pair, the distinct labels of a pair joined. */
function edges(
  diagram: Diagram,
  list: readonly (readonly [string, string, string | null])[],
): void {
  const pairs = new Map<string, { from: string; to: string; labels: string[] }>();
  for (const [from, to, text] of list) {
    if (from === to) continue;
    const key = `${from} ${to}`;
    const pair = pairs.get(key) ?? { from, to, labels: [] };
    if (text !== null && !pair.labels.includes(text)) pair.labels.push(text);
    pairs.set(key, pair);
  }
  for (const { from, to, labels } of pairs.values()) {
    const text = labels.length === 0 ? "" : `|"${label(labels.join("; "))}"|`;
    diagram.lines.push(`  ${node(from)} -->${text} ${node(to)}`);
  }
}

function finish(diagram: Diagram): string {
  const lines = [
    "```mermaid",
    "---",
    "config:",
    "  layout: elk",
    "---",
    "flowchart TB",
    ...diagram.lines,
  ];
  for (const cls of Object.keys(CLASSES) as Class[]) {
    if (diagram.classes.has(cls)) lines.push(`  classDef ${cls} ${CLASSES[cls]}`);
  }
  for (const id of diagram.boundaries) lines.push(`  style ${id} ${BOUNDARY}`);
  lines.push("```");
  return lines.join("\n");
}

const person = (each: Element): string => `${label(each.name)}<br/>[Person]`;
const external = (each: Element): string => `${label(each.name)}<br/>[External system]`;

const usesOf = (from: string, list: readonly Use[]): (readonly [string, string, string | null])[] =>
  list.map(({ to, label: text }) => [from, to, text] as const);

/** Level 1: the system as one box, the people who use it and the external systems around it. */
export function contextDiagram(map: ModuleMap): string {
  const { system } = map;
  const diagram = start();
  const inside = new Set(map.containers.map((each) => each.id));
  const lift = (id: string): string => (inside.has(id) ? system.id : id);
  for (const each of map.people) box(diagram, "  ", each.id, person(each), "person");
  box(diagram, "  ", system.id, `${label(system.name)}<br/>[Software system]`, "system");
  for (const each of map.externals) box(diagram, "  ", each.id, external(each), "ext");
  edges(
    diagram,
    [
      ...map.people.flatMap((each) => usesOf(each.id, each.uses)),
      ...usesOf(system.id, system.uses),
      ...map.containers.flatMap((each) => usesOf(each.id, each.uses)),
      ...map.externals.flatMap((each) => usesOf(each.id, each.uses)),
    ].map(([from, to, text]) => [lift(from), lift(to), text] as const),
  );
  return finish(diagram);
}

/** Level 2: the containers inside the system boundary, with the people and external systems. */
export function containersDiagram(map: ModuleMap): string | null {
  if (map.containers.length === 0) return null;
  const { system } = map;
  const diagram = start();
  for (const each of map.people) box(diagram, "  ", each.id, person(each), "person");
  diagram.lines.push(`  subgraph ${boundary(system.id)}["${label(system.name)}"]`);
  for (const each of map.containers) {
    const kind = each.technology === null ? "Container" : `Container: ${each.technology}`;
    box(diagram, "    ", each.id, `${label(each.name)}<br/>[${label(kind)}]`, "system");
  }
  diagram.lines.push("  end");
  diagram.boundaries.push(boundary(system.id));
  for (const each of map.externals) box(diagram, "  ", each.id, external(each), "ext");
  edges(diagram, [
    ...map.people.flatMap((each) => usesOf(each.id, each.uses)),
    ...map.containers.flatMap((each) => usesOf(each.id, each.uses)),
    ...map.externals.flatMap((each) => usesOf(each.id, each.uses)),
  ]);
  return finish(diagram);
}

/**
 * Level 3 as a module map: one diagram per container that has modules, or one for the system,
 * each framed by the boundary that names it.
 */
export function moduleDiagrams(map: ModuleMap): readonly string[] {
  const groups =
    map.containers.length === 0
      ? [{ id: map.system.id, name: map.system.name, container: null }]
      : map.containers.map((each) => ({ id: each.id, name: each.name, container: each.id }));
  return groups.flatMap((group) => {
    const modules = map.modules.filter((each) => each.container === group.container);
    if (modules.length === 0) return [];
    const diagram = start();
    diagram.lines.push(`  subgraph ${boundary(group.id)}["${label(group.name)}"]`);
    for (const each of modules) {
      box(diagram, "    ", each.id, `${label(each.id)}<br/>${label(each.path)}`, "system");
    }
    diagram.lines.push("  end");
    diagram.boundaries.push(boundary(group.id));
    edges(
      diagram,
      modules.flatMap((each) => usesOf(each.id, each.uses)),
    );
    return [finish(diagram)];
  });
}

/** The generated text between the markers of each region; empty when the map has nothing for it. */
export function regionTexts(map: ModuleMap): Readonly<Record<Region, string>> {
  const containers = containersDiagram(map);
  const modules = moduleDiagrams(map).join("\n\n");
  const wrap = (text: string): string => (text === "" ? "" : `\n${text}\n`);
  return {
    context: wrap(contextDiagram(map)),
    containers: wrap(containers ?? ""),
    modules: wrap(modules),
  };
}

const open = (region: Region): string =>
  `<!-- bdk-arch:${region} - generated by bdk arch render from the module map; do not edit -->`;
const close = (region: Region): string => `<!-- /bdk-arch:${region} -->`;

interface Found {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

/** Where a region's text lies in the doc, between its markers; undefined when it has none. */
function find(doc: string, region: Region): Found | undefined {
  const opening = new RegExp(`<!-- bdk-arch:${region}( [^\\n]*)? -->`).exec(doc);
  if (opening === null) return undefined;
  const start = opening.index + opening[0].length;
  const end = doc.indexOf(close(region), start);
  if (end < 0) return undefined;
  return { start, end, text: doc.slice(start, end) };
}

/** The text of each region of the doc; null for a region without both markers. */
export function readRegions(doc: string): Readonly<Record<Region, string | null>> {
  const read = (region: Region): string | null => find(doc, region)?.text ?? null;
  return { context: read("context"), containers: read("containers"), modules: read("modules") };
}

export type Change = "unchanged" | "written" | "added";

/**
 * The doc with each region's text replaced, and what happened to each region. A region the doc
 * lacks is appended under its heading, unless the map has nothing for it.
 */
export function writeRegions(
  doc: string,
  texts: Readonly<Record<Region, string>>,
): { readonly doc: string; readonly changes: Readonly<Record<Region, Change>> } {
  let result = doc;
  const changes = {} as Record<Region, Change>;
  for (const region of REGIONS) {
    const text = texts[region];
    const found = find(result, region);
    if (found !== undefined) {
      changes[region] = found.text === text ? "unchanged" : "written";
      result = `${result.slice(0, found.start)}${text}${result.slice(found.end)}`;
    } else if (text === "") {
      changes[region] = "unchanged";
    } else {
      changes[region] = "added";
      const ending = result.endsWith("\n") ? "" : "\n";
      result = `${result}${ending}\n${HEADINGS[region]}\n\n${open(region)}${text}${close(region)}\n`;
    }
  }
  return { doc: result, changes };
}
