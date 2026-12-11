// One plan part as `bdk plan check` reads it (`docs/bdk/concepts/stages.md`): the
// frontmatter `/bdk:plan-draft` writes checked key by key, the measures the part limits apply to,
// the scenarios or AC ids it owns, the `Verified by:` lines the present-scenario check reads and
// the reference patterns under `## Pattern`.
// Faults are values, so one call reports every fault of a plan.

import { readFrontmatter } from "../../shared/frontmatter/index.ts";

export interface Part {
  /** The file stem, `01` for `01.md`. */
  readonly id: string;
  /** Empty when `depends-on` is missing or invalid. */
  readonly dependsOn: readonly string[];
  /** The distinct paths of `files`, in their first order; empty when `files` is invalid. */
  readonly files: readonly string[];
  readonly tasks: number;
  readonly bytes: number;
  /** The scenarios under `## Acceptance scenarios`, in their order. */
  readonly scenarios: readonly Scenario[];
  /** The AC ids the items under `## Acceptance scenarios` start with (`- AC-2`), in their order. */
  readonly acs: readonly string[];
  /** The text after `Verified by:` of every such line under `## Tasks`, in their order. */
  readonly verifiedBy: readonly string[];
  /** The items under `## Pattern`; undefined when the part has no such section. */
  readonly patterns: readonly Pattern[] | undefined;
  /** What breaks the frontmatter rules, one sentence per key. */
  readonly faults: readonly string[];
}

export interface Scenario {
  /** The text after the last `Scenario: `, without the marker. */
  readonly name: string;
  /** True when the line ends with the marker ` (behaviour present)`. */
  readonly present: boolean;
}

export const PRESENT_MARKER = " (behaviour present)";

/**
 * One item under a part's `## Pattern`: existing code the part follows (`` `src/a.ts:10-40` ``
 * and a sentence), a rule of the pack (`BDK-DP-3: ...`), a new pattern with its reason
 * (`New: ...`), or an item in none of these forms, kept as written for the message.
 */
export type Pattern =
  | { readonly kind: "code"; readonly path: string; readonly from: number; readonly to: number }
  | { readonly kind: "rule"; readonly id: string }
  | { readonly kind: "new" }
  | { readonly kind: "invalid"; readonly text: string };

/** The part id of a file name, or undefined when the file is no part. */
export function partId(name: string): string | undefined {
  return /^(\d{2})\.md$/.exec(name)?.[1];
}

const isStrings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

/** Why `path` is not an exact repository-relative file path, or undefined when it is one. */
function pathFault(path: string): string | undefined {
  if (path === "") return "an empty path";
  if (/[*?]/.test(path)) return "a glob, not a file path";
  if (path.endsWith("/")) return "a directory, not a file path";
  if (path.startsWith("/") || /^[A-Za-z]:[\\/]/.test(path)) {
    return "an absolute path, not a repository-relative one";
  }
  if (path.split(/[\\/]/).includes("..")) return "a path with a .. segment";
  return undefined;
}

function show(value: unknown): string {
  return typeof value === "string" ? `"${value}"` : JSON.stringify(value);
}

/**
 * The lines of the level-2 section `title`, up to the next `#` or `##` heading, outside fenced
 * code blocks; the deeper headings stay in. Undefined when the text has no such section.
 */
function sectionLines(text: string, title: string): string[] | undefined {
  let found = false;
  let inSection = false;
  let fence: string | undefined;
  const lines: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const marker = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (marker !== undefined) {
      if (fence === undefined) fence = marker;
      else if (marker.startsWith(fence)) fence = undefined;
      continue;
    }
    if (fence !== undefined) continue;
    const heading = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line);
    if (heading !== null) {
      const level = heading[1]?.length ?? 0;
      if (level <= 2) {
        inSection = level === 2 && heading[2] === title;
        found ||= inSection;
        continue;
      }
    }
    if (inSection) lines.push(line);
  }
  return found ? lines : undefined;
}

/** The numbered list items under `## Tasks`, up to the next `#` or `##` heading. */
export function countTasks(text: string): number {
  return (sectionLines(text, "Tasks") ?? []).filter((line) => /^\d+[.)] /.test(line)).length;
}

/** The list items under `## Acceptance scenarios` that name a `Scenario: `. */
export function readScenarios(text: string): Scenario[] {
  const scenarios: Scenario[] = [];
  for (const line of sectionLines(text, "Acceptance scenarios") ?? []) {
    const item = /^\s*[-*+]\s+(.*?)\s*$/.exec(line)?.[1];
    const at = item?.lastIndexOf("Scenario: ") ?? -1;
    if (item === undefined || at === -1) continue;
    const named = item.slice(at + "Scenario: ".length);
    const present = named.endsWith(PRESENT_MARKER);
    const name = (present ? named.slice(0, -PRESENT_MARKER.length) : named).trim();
    if (name !== "") scenarios.push({ name, present });
  }
  return scenarios;
}

/** The AC ids the list items under `## Acceptance scenarios` start with: `- AC-2: <text>`. */
export function readAcs(text: string): string[] {
  return (sectionLines(text, "Acceptance scenarios") ?? []).flatMap((line) => {
    const id = /^\s*[-*+]\s+(AC-[1-9]\d*)\b/.exec(line)?.[1];
    return id === undefined ? [] : [id];
  });
}

/** The title of a part: its `#` heading without the `Part NN:` prefix; empty without one. */
export function readTitle(text: string): string {
  for (const line of text.split(/\r?\n/)) {
    const heading = /^#\s+(.*?)\s*#*\s*$/.exec(line)?.[1];
    if (heading !== undefined) return heading.replace(/^Part\s+\d{2}\s*[:.-]\s*/, "");
  }
  return "";
}

/**
 * The paths a part deletes: each task under `## Tasks` written as `Delete <path>` (the path bare
 * or in backticks), when the path is one of the part's `files`.
 */
export function readDeleted(text: string, files: readonly string[]): string[] {
  const deleted = (sectionLines(text, "Tasks") ?? []).flatMap((line) => {
    const path = /^\d+[.)]\s+Delete\s+`?([^\s`]+?)`?(?=$|[\s:,;])/.exec(line)?.[1];
    return path !== undefined && files.includes(path) ? [path] : [];
  });
  return [...new Set(deleted)];
}

/** The text after `Verified by:` of every list item under `## Tasks` that starts with it. */
export function readVerifiedBy(text: string): string[] {
  return (sectionLines(text, "Tasks") ?? []).flatMap((line) => {
    const rest = /^\s*[-*+]\s+Verified by:\s*(.*?)\s*$/.exec(line)?.[1];
    return rest === undefined ? [] : [rest];
  });
}

/** One `## Pattern` item, by its form. */
function readPattern(item: string): Pattern {
  const code = /^`([^`:\s]+):(\d+)(?:-(\d+))?`\s+\S/.exec(item);
  if (code !== null) {
    const from = Number(code[2]);
    return { kind: "code", path: code[1] ?? "", from, to: Number(code[3] ?? code[2]) };
  }
  const rule = /^(BDK-DP-[1-9]\d*):\s+\S/.exec(item);
  if (rule !== null) return { kind: "rule", id: rule[1] ?? "" };
  if (/^New:\s+\S/.test(item)) return { kind: "new" };
  return { kind: "invalid", text: item };
}

/** One item under `## Pattern`: the item as written, and its form. */
export interface PatternItem {
  readonly item: string;
  readonly pattern: Pattern;
}

/** The list items under `## Pattern` as written, with their form; undefined without the section. */
export function readPatternItems(text: string): PatternItem[] | undefined {
  return sectionLines(text, "Pattern")?.flatMap((line) => {
    const item = /^[-*+]\s+(.*?)\s*$/.exec(line)?.[1];
    return item === undefined ? [] : [{ item, pattern: readPattern(item) }];
  });
}

/** The list items under `## Pattern`, by their form; undefined without the section. */
export function readPatterns(text: string): Pattern[] | undefined {
  return readPatternItems(text)?.map((each) => each.pattern);
}

/**
 * The scenario names of a Change's issue body: the level-3 headings under its
 * `## Acceptance scenarios`, in their order. Undefined when the issue has no such section;
 * empty when it holds `None.` or `Split into sub-issues.`.
 */
export function readIssueScenarios(text: string): string[] | undefined {
  return sectionLines(text, "Acceptance scenarios")?.flatMap((line) => {
    const name = /^###\s+(.*?)\s*#*\s*$/.exec(line)?.[1];
    return name === undefined || name === "" ? [] : [name];
  });
}

/**
 * The acceptance criteria of a Change's issue body: the AC ids of the bullets under
 * `## Proposal` / `### Acceptance`, in their order, without a struck one (`~~AC-3`, dropped).
 */
export function readIssueAcs(text: string): string[] {
  let inAcceptance = false;
  return (sectionLines(text, "Proposal") ?? []).flatMap((line) => {
    const heading = /^###\s+(.*?)\s*#*\s*$/.exec(line)?.[1];
    if (heading !== undefined) {
      inAcceptance = heading === "Acceptance";
      return [];
    }
    if (/^#{4,}\s/.test(line)) return [];
    const id = inAcceptance ? /^[-*]\s+(AC-[1-9]\d*)\b/.exec(line)?.[1] : undefined;
    return id === undefined ? [] : [id];
  });
}

/** The frontmatter as a mapping, or the fault `bdk plan check` reports for it. */
function frontmatter(
  text: string,
): { readonly data: Readonly<Record<string, unknown>> } | { readonly fault: string } {
  const read = readFrontmatter(text);
  if (!("fault" in read)) return read;
  switch (read.fault) {
    case "missing":
      return { fault: "has no frontmatter between --- lines" };
    case "yaml":
      return { fault: `frontmatter is not YAML: ${read.message.split("\n")[0] ?? ""}` };
    case "not-mapping":
      return { fault: "frontmatter is not a mapping" };
  }
}

/** Reads part `id` from the text of its file. */
export function readPart(id: string, text: string): Part {
  const measures = {
    id,
    tasks: countTasks(text),
    bytes: new TextEncoder().encode(text).length,
    scenarios: readScenarios(text),
    acs: readAcs(text),
    verifiedBy: readVerifiedBy(text),
    patterns: readPatterns(text),
  };
  const found = frontmatter(text);
  if ("fault" in found) {
    return { ...measures, dependsOn: [], files: [], faults: [found.fault] };
  }
  const { data } = found;
  const faults: string[] = [];

  if (data.id !== id) {
    const was = data.id === undefined ? "missing" : show(data.id);
    faults.push(`id is ${was}, not the quoted file stem "${id}"`);
  }

  const deps = data["depends-on"];
  if (deps === undefined) faults.push("depends-on is missing; use [] for none");
  else if (!isStrings(deps)) faults.push("depends-on is not a list of quoted part ids");

  // A plan written for parallel worktrees must not pass and keep telling its reader so.
  if ("isolation" in data) {
    faults.push(
      "isolation is no longer a part key: parts run one after another in the main checkout; remove it",
    );
  }

  const listed = data.files;
  let files: string[] = [];
  if (listed === undefined) faults.push("files is missing");
  else if (!isStrings(listed)) faults.push("files is not a list of paths");
  else if (listed.length === 0) faults.push("files is empty");
  else {
    files = [...new Set(listed)];
    for (const path of files) {
      const fault = pathFault(path);
      if (fault !== undefined) faults.push(`files holds ${path}, ${fault}`);
    }
  }

  return {
    ...measures,
    dependsOn: isStrings(deps) ? [...new Set(deps)] : [],
    files,
    faults,
  };
}
