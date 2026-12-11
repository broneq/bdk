// The plan summary of a Change as the page shows it (#551): the facts the run files hold,
// arranged top down for the decision whether to execute - the counts, the file tree with each
// file's state and parts, the reference patterns and the coverage of the issue's scenarios or
// acceptance criteria. Pure: the use case reads the files and passes them in.

/** A reference pattern of a part, as the plan slice reads it. */
export type Pattern =
  | { readonly kind: "code"; readonly path: string; readonly from: number; readonly to: number }
  | { readonly kind: "rule"; readonly id: string }
  | { readonly kind: "new" }
  | { readonly kind: "invalid"; readonly text: string };

/** One plan part as the page reads it: the fields of the plan slice's `PlanPart` it uses. */
export interface ShapePart {
  readonly id: string;
  readonly title: string;
  readonly text: string;
  readonly dependsOn: readonly string[];
  readonly files: readonly string[];
  readonly deleted: readonly string[];
  readonly tasks: number;
  readonly scenarios: readonly string[];
  readonly acs: readonly string[];
  readonly verifiedBy: readonly string[];
  readonly patterns: readonly { readonly item: string; readonly pattern: Pattern }[];
  readonly wave: number | null;
}

/** The plan of a Change as the page reads it: the plan slice's `PlanShape`. */
export interface PlanShape {
  readonly parts: readonly ShapePart[];
  readonly waves: readonly { readonly wave: number; readonly parts: readonly string[] }[];
  readonly issue: { readonly scenarios: readonly string[]; readonly acs: readonly string[] } | null;
}

export type FileState = "new" | "changed" | "deleted";

export interface PlannedFile {
  readonly path: string;
  readonly state: FileState;
  /** The parts listing it, in id order. */
  readonly parts: readonly string[];
}

export interface TreeDir {
  /** The directory's path segments from its parent, joined by `/` when a chain is collapsed. */
  readonly name: string;
  readonly dirs: readonly TreeDir[];
  readonly files: readonly (PlannedFile & { readonly name: string })[];
}

export interface PatternRow {
  /** `path:from-to`, a rule id, `New` or the item as written when it has no known form. */
  readonly reference: string;
  readonly kind: "code" | "rule" | "new" | "invalid";
  /** The sentence after the reference. */
  readonly sentence: string;
  readonly parts: readonly string[];
}

export interface CoverageRow {
  /** A scenario name or an AC id. */
  readonly name: string;
  /** The parts that own it; exactly one in a sound plan. */
  readonly owners: readonly string[];
  /** Per part id, how many of its `Verified by:` lines name it. */
  readonly mentions: Readonly<Record<string, number>>;
}

export interface Coverage {
  /** What the parts own: the issue's scenarios when it has any, its AC ids otherwise. */
  readonly kind: "scenario" | "ac";
  readonly rows: readonly CoverageRow[];
  /** Owned exactly once. */
  readonly owned: number;
}

/** Whether a file exists in the project before the plan is built. */
export type Exists = (path: string) => boolean;

/** Each file the plan lists, in path order, with its state and parts. */
export function plannedFiles(shape: PlanShape, exists: Exists): PlannedFile[] {
  const parts = new Map<string, string[]>();
  const deleted = new Set<string>();
  for (const part of shape.parts) {
    for (const path of part.files) parts.set(path, [...(parts.get(path) ?? []), part.id]);
    for (const path of part.deleted) deleted.add(path);
  }
  return [...parts]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([path, ids]) => ({
      path,
      parts: ids,
      state: deleted.has(path) ? "deleted" : exists(path) ? "changed" : "new",
    }));
}

interface MutableDir {
  readonly dirs: Map<string, MutableDir>;
  readonly files: (PlannedFile & { readonly name: string })[];
}

function freeze(name: string, dir: MutableDir): TreeDir {
  const dirs = [...dir.dirs]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([child, sub]) => freeze(child, sub));
  const only = dirs[0];
  // A directory whose one entry is a directory shows as one row: `src/commands`.
  if (name !== "" && dir.files.length === 0 && dirs.length === 1 && only !== undefined) {
    return { ...only, name: `${name}/${only.name}` };
  }
  return { name, dirs, files: dir.files };
}

/** The planned files as a directory tree; the root's name is empty. */
export function fileTree(files: readonly PlannedFile[]): TreeDir {
  const root: MutableDir = { dirs: new Map(), files: [] };
  for (const file of files) {
    const segments = file.path.split("/");
    const name = segments.pop() ?? file.path;
    let dir = root;
    for (const segment of segments) {
      let next = dir.dirs.get(segment);
      if (next === undefined) {
        next = { dirs: new Map(), files: [] };
        dir.dirs.set(segment, next);
      }
      dir = next;
    }
    dir.files.push({ ...file, name });
  }
  return freeze("", root);
}

/** The reference patterns of the parts, one row per item as written, in first-part order. */
export function patternRows(shape: PlanShape): PatternRow[] {
  const rows = new Map<string, { row: Omit<PatternRow, "parts">; parts: string[] }>();
  for (const part of shape.parts) {
    for (const { item, pattern } of part.patterns) {
      const found = rows.get(item);
      if (found !== undefined) {
        if (!found.parts.includes(part.id)) found.parts.push(part.id);
        continue;
      }
      let row: Omit<PatternRow, "parts">;
      switch (pattern.kind) {
        case "code": {
          const lines =
            pattern.from === pattern.to
              ? String(pattern.from)
              : `${String(pattern.from)}-${String(pattern.to)}`;
          row = {
            kind: "code",
            reference: `${pattern.path}:${lines}`,
            sentence: item.replace(/^`[^`]*`\s*/, ""),
          };
          break;
        }
        case "rule":
          row = {
            kind: "rule",
            reference: pattern.id,
            sentence: item.replace(/^BDK-DP-\d+:\s*/, ""),
          };
          break;
        case "new":
          row = { kind: "new", reference: "New", sentence: item.replace(/^New:\s*/, "") };
          break;
        case "invalid":
          row = { kind: "invalid", reference: "", sentence: item };
          break;
      }
      rows.set(item, { row, parts: [part.id] });
    }
  }
  return [...rows.values()].map(({ row, parts }) => ({ ...row, parts }));
}

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Whether a `Verified by:` line names the scenario or AC id `name`. */
function names(line: string, kind: Coverage["kind"], name: string): boolean {
  const pattern =
    kind === "scenario"
      ? new RegExp(`Scenario: ${escapeRegExp(name)}(?=$|[,;])`)
      : new RegExp(`\\b${escapeRegExp(name)}\\b(?!\\d)`);
  return pattern.test(line);
}

/**
 * The issue's scenarios, or without scenarios its AC ids, each with the parts that own it and the
 * `Verified by:` lines of each part that name it. Null without an issue.
 */
export function coverage(shape: PlanShape): Coverage | null {
  if (shape.issue === null) return null;
  const kind = shape.issue.scenarios.length > 0 ? "scenario" : "ac";
  const wanted = kind === "scenario" ? shape.issue.scenarios : shape.issue.acs;
  const rows = wanted.map((name): CoverageRow => {
    const owners = shape.parts
      .filter((part) => (kind === "scenario" ? part.scenarios : part.acs).includes(name))
      .map((part) => part.id);
    const mentions: Record<string, number> = {};
    for (const part of shape.parts) {
      const count = part.verifiedBy.filter((line) => names(line, kind, name)).length;
      if (count > 0) mentions[part.id] = count;
    }
    return { name, owners, mentions };
  });
  return { kind, rows, owned: rows.filter((row) => row.owners.length === 1).length };
}

/** The items of the level-2 section `title` of a Markdown text, one per top-level bullet. */
export function sectionItems(text: string, title: string): string[] {
  const items: string[] = [];
  let inside = false;
  for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
    const heading = /^(#{1,2})\s+(.*?)\s*$/.exec(line);
    if (heading !== null) {
      inside = heading[1] === "##" && heading[2] === title;
      continue;
    }
    if (!inside) continue;
    const item = /^[-*+]\s+(.*?)\s*$/.exec(line)?.[1];
    if (item !== undefined) items.push(item);
    else if (/^\s+\S/.test(line) && items.length > 0) {
      items[items.length - 1] = `${items.at(-1) ?? ""} ${line.trim()}`;
    }
  }
  return items.filter((item) => !/^none\.?$/i.test(item));
}

/** The `##` sections of a Markdown text in order, each with its body; text before the first dropped. */
export function sections(text: string): { readonly title: string; readonly body: string }[] {
  const out: { title: string; lines: string[] }[] = [];
  for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
    const heading = /^##\s+(.*?)\s*$/.exec(line);
    if (heading !== null) out.push({ title: heading[1] ?? "", lines: [] });
    else out.at(-1)?.lines.push(line);
  }
  return out.map(({ title, lines }) => ({ title, body: lines.join("\n").trim() }));
}
