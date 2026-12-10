// The plan checks of `bdk plan check` (`docs/bdk/concepts/stages.md`): pure rules over the
// parts read from one directory. Waves are longest-path layers of `depends-on`; the parts of one
// wave run at the same time in one checkout, so no two of them may list the same file (#542). The
// verify groups cut the parts into the plan verifiers' shares of `plan.verify.max-context-tokens`.

import { PRESENT_MARKER } from "./part.ts";
import type { Part } from "./part.ts";

/** The ending of the `Verified by:` line of a present scenario (ADR-0022). */
export const PRESENT_ENDING = "; it passes at its first run, the behaviour is present";

/** Every check, in the order problems are listed. */
export const CHECKS = [
  "no-parts",
  "name",
  "frontmatter",
  "no-tasks",
  "max-tasks",
  "max-files",
  "max-bytes",
  "present-scenario",
  "pattern",
  "scenario-coverage",
  "unknown-dependency",
  "cycle",
  "shared-file",
] as const;
export type Check = (typeof CHECKS)[number];

export interface ProblemDoc {
  /** What the problem means, for a user reading a failed check. */
  readonly meaning: string;
  /** What to do about it. */
  readonly fix: string;
}

/**
 * The user text of every check, in the order of `CHECKS`. The Reference renders it under
 * `bdk plan check` (`pnpm docs:reference`); a check without its text does not compile.
 */
export const PROBLEMS: Readonly<Record<Check, ProblemDoc>> = {
  "no-parts": {
    meaning: "The directory holds no part file `NN.md`, so there is no plan to check.",
    fix: "Check the path: it is `.bdk/runs/<change>/plan/parts`. When it is right, run `/bdk:plan <change>` to write the parts.",
  },
  name: {
    meaning:
      "A `.md` file in the directory is not named `NN.md` (two digits), so it is not read as a part.",
    fix: "Rename it to the next free `NN.md` when it is a part, and set its `id` to match; otherwise move it out of the directory.",
  },
  frontmatter: {
    meaning:
      "The frontmatter of a part breaks a rule; the message names the key. The part gets no wave until it is fixed.",
    fix: 'Fix the key the message names: `id` is the quoted file stem (`"01"`), `depends-on` a list of quoted part ids (`[]` for none), and `files` lists exact repository-relative file paths, with no glob, directory, absolute path or `..`. Remove `isolation`: every part runs in the main checkout, one after another.',
  },
  "no-tasks": {
    meaning: "The part has no numbered task under its `## Tasks` heading.",
    fix: "Write its tasks as a numbered list under a level-2 `## Tasks` heading, or remove the part when it has nothing to build.",
  },
  "max-tasks": {
    meaning: "The part has more tasks than `plan.part.max-tasks` allows.",
    fix: "Split the part in two; parts that do not depend on each other share a wave. Raise `plan.part.max-tasks` only when your agents handle bigger parts well.",
  },
  "max-files": {
    meaning:
      "The part lists more files than `plan.part.max-files` allows; a file listed twice counts once.",
    fix: "Split the part in two by the files it touches. Raise `plan.part.max-files` only when your agents handle bigger parts well.",
  },
  "max-bytes": {
    meaning: "The part file is larger, in bytes, than `plan.part.max-bytes` allows.",
    fix: "Split the part in two, or cut text the implementer does not need. Raise `plan.part.max-bytes` only when your agents handle bigger parts well.",
  },
  "present-scenario": {
    meaning: `A scenario the part marks \`${PRESENT_MARKER}\` has no \`Verified by:\` line that names it and ends \`${PRESENT_ENDING}\`, or a line with that ending also names a scenario of the part that is not marked. The implementer reads the ending as a test that passes before any code; without it, it stops the part when the test passes, and on an unmarked scenario it takes a missing behaviour for a present one.`,
    fix: `Give each present scenario a \`Verified by:\` line of its own in the task that adds its test (a task may hold several): the scenario, the test with its exact input and expected result, and the ending \`${PRESENT_ENDING}\`. Name the other scenarios of the task on a line without it. When the behaviour is not present after all, remove the marker.`,
  },
  pattern: {
    meaning:
      "The part names no reference pattern, or names one the check cannot read or find. Every part follows a pattern its implementer can open: existing code as `` `path:from-to` `` and one sentence, a design-pattern rule of the pack, or a new pattern with the reason none fits. A code pattern must point at lines of a file the project holds now.",
    fix: "Write a `## Pattern` section with one item per pattern: `` - `src/export-json.ts:8-30` writes a date range to a file; the CSV export follows its flow ``, `- BDK-DP-3: <why the rule shapes the part>`, or `- New: <why no existing code fits>`. Correct a path or line range that does not exist.",
  },
  "scenario-coverage": {
    meaning:
      "Checked only with `--issue`. The parts own the issue's scenarios when it has any, its acceptance criteria otherwise (ADR-0038). A scenario of the issue's `## Acceptance scenarios` (a `###` heading), or without scenarios an AC id under `## Proposal` / `### Acceptance` that is not struck, is named by no part, or by more than one; a part's `Scenario:` or `AC-<n>` line names none of the issue's; a part names an AC id while the issue has scenarios; or the issue has neither. Names match exactly, so a scenario the design renamed leaves its old name unknown and its new one uncovered.",
    fix: "Give each scenario of the issue to exactly one part, the part whose code makes it true, as a `- Scenario: <heading>` line under its `## Acceptance scenarios`, written as the heading is; without scenarios, give each AC id the same way as a `- AC-<n>: <its text>` line. Correct or remove a line that names nothing of the issue. When the issue has neither, its proposal is not done.",
  },
  "unknown-dependency": {
    meaning:
      "`depends-on` names a part id that has no part file. The part gets no wave, and neither does any part that depends on it.",
    fix: "Correct the id, or remove it from `depends-on`.",
  },
  cycle: {
    meaning:
      "Parts depend on each other in a cycle, or a part depends on itself, so no order can build them. They get no wave.",
    fix: "Remove the edge that is not needed: `depends-on` lists only the parts whose output a part uses. When two parts truly need each other, move what both need into a part of its own that both depend on, or merge them.",
  },
  "shared-file": {
    meaning:
      "Two parts of one wave list the same file. The parts of a wave are built at the same time in one checkout, so both would change that file at once.",
    fix: "Give the file to one part: move the work on it into that part, merge the two parts, or make the later one depend on the other when it uses its output.",
  },
};

/**
 * What the parts of a Change own, for the scenario-coverage check: the `###` headings of the
 * issue's `## Acceptance scenarios` (`undefined` without the section), and its AC ids, which the
 * parts own when it has no scenario.
 */
export interface IssueScenarios {
  /** The issue file as the user named it, for the messages. */
  readonly path: string;
  readonly names: readonly string[] | undefined;
  readonly acs: readonly string[];
  /** The size of the issue file, which every plan verifier reads beside its parts. */
  readonly bytes?: number;
}

export interface Problem {
  readonly check: Check;
  /** The part ids the problem concerns, ascending; empty for a stray file or no parts. */
  readonly parts: readonly string[];
  readonly message: string;
}

export interface Limits {
  readonly maxTasks: number;
  readonly maxFiles: number;
  readonly maxBytes: number;
  /** `plan.verify.max-context-tokens`: the share of one plan verifier. */
  readonly maxContextTokens: number;
}

/** A file of the project as it is before the plan is built. */
export interface RepoFile {
  readonly bytes: number;
  readonly lines: number;
}

/** Looks a repository-relative path up in the project; undefined when it does not exist. */
export type Repo = (path: string) => RepoFile | undefined;

/** The token estimate of a text: about four bytes a token. */
export const BYTES_PER_TOKEN = 4;

export interface PartSummary {
  readonly id: string;
  readonly dependsOn: readonly string[];
  readonly tasks: number;
  readonly files: number;
  readonly bytes: number;
  readonly wave: number | null;
}

export interface Wave {
  readonly wave: number;
  readonly parts: readonly string[];
}

/** One plan verifier's share: parts in wave order, and its token estimate. */
export interface VerifyGroup {
  readonly group: number;
  readonly parts: readonly string[];
  readonly tokens: number;
}

export interface Checked {
  readonly parts: readonly PartSummary[];
  readonly waves: readonly Wave[];
  readonly verifyGroups: readonly VerifyGroup[];
  readonly problems: readonly Problem[];
}

const byId = <T extends { readonly id: string }>(a: T, b: T): number =>
  a.id < b.id ? -1 : a.id > b.id ? 1 : 0;

/** Parts of a cycle, one set per cycle: Tarjan's strongly connected components, in id order. */
function cycles(parts: readonly Part[], known: ReadonlySet<string>): string[][] {
  const index = new Map<string, number>();
  const low = new Map<string, number>();
  const stack: string[] = [];
  const onStack = new Set<string>();
  const edges = new Map(
    parts.map((part) => [part.id, part.dependsOn.filter((id) => known.has(id)).sort()]),
  );
  const found: string[][] = [];
  const visit = (id: string): void => {
    index.set(id, index.size);
    low.set(id, index.get(id) ?? 0);
    stack.push(id);
    onStack.add(id);
    for (const next of edges.get(id) ?? []) {
      if (!index.has(next)) {
        visit(next);
        low.set(id, Math.min(low.get(id) ?? 0, low.get(next) ?? 0));
      } else if (onStack.has(next)) {
        low.set(id, Math.min(low.get(id) ?? 0, index.get(next) ?? 0));
      }
    }
    if (low.get(id) !== index.get(id)) return;
    const component: string[] = [];
    for (let member = stack.pop(); member !== undefined; member = stack.pop()) {
      onStack.delete(member);
      component.push(member);
      if (member === id) break;
    }
    if (component.length > 1 || (edges.get(id) ?? []).includes(id)) found.push(component.sort());
  };
  for (const part of parts) if (!index.has(part.id)) visit(part.id);
  return found;
}

const escape = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** True when `line` holds `name` as whole words. */
const names = (line: string, name: string): boolean =>
  new RegExp(`(?<!\\w)${escape(name)}(?!\\w)`).test(line);

/** The present-scenario problems of one part, one message each. */
function presentProblems(part: Part): string[] {
  const present = part.scenarios.filter((s) => s.present).map((s) => s.name);
  if (present.length === 0) return [];
  const others = part.scenarios
    .filter((s) => !s.present && !present.includes(s.name))
    .map((s) => s.name);
  const ending = part.verifiedBy.filter((line) => line.endsWith(PRESENT_ENDING));
  const messages: string[] = [];
  for (const name of present) {
    if (ending.some((line) => names(line, name))) continue;
    messages.push(
      `scenario "${name}" is marked${PRESENT_MARKER}, but no Verified by: line names it and ends "${PRESENT_ENDING}"`,
    );
  }
  // Only the scenarios a line names count, not a test's input or output (`Total: 0.00`): the
  // text before its first "; ", without code spans. A present name that holds an unmarked one
  // ("Total" in "Total of an empty ledger") is not it.
  const longestFirst = [...present].sort((a, b) => b.length - a.length);
  const mixed = new Set<string>();
  for (const line of ending) {
    const named = (line.split("; ")[0] ?? "").replace(/`[^`]*`/g, " ");
    const rest = longestFirst.reduce((text, name) => text.split(name).join(" "), named);
    for (const name of others) if (names(rest, name)) mixed.add(name);
  }
  for (const name of others.filter((other) => mixed.has(other))) {
    messages.push(
      `a Verified by: line that ends "${PRESENT_ENDING}" names "${name}", which is not marked${PRESENT_MARKER}`,
    );
  }
  return messages;
}

const list = (ids: readonly string[]): string =>
  ids.length <= 1 ? (ids[0] ?? "") : `${ids.slice(0, -1).join(", ")} and ${String(ids.at(-1))}`;

interface Found {
  parts: string[];
  message: string;
}

/** How the coverage messages name an owned thing: as a part's line, and as the issue's. */
interface Naming {
  readonly unknown: (name: string, path: string) => string;
  readonly label: (name: string) => string;
}

const SCENARIO: Naming = {
  unknown: (name, path) => `Scenario: ${name} names no scenario of ${path}`,
  label: (name) => `scenario "${name}"`,
};

const AC: Naming = {
  unknown: (id, path) => `${id} names no acceptance criterion of ${path}`,
  label: (id) => id,
};

/** Each name of `wanted` owned by exactly one part, and no part owning a name outside it. */
function ownership(
  owned: readonly { id: string; names: readonly string[] }[],
  wanted: readonly string[],
  naming: Naming,
  path: string,
): Found[] {
  const known = new Set(wanted);
  const owners = new Map<string, string[]>();
  const found: Found[] = [];
  for (const part of owned) {
    for (const name of new Set(part.names)) {
      if (known.has(name)) owners.set(name, [...(owners.get(name) ?? []), part.id]);
      else found.push({ parts: [part.id], message: naming.unknown(name, path) });
    }
  }
  for (const name of known) {
    const ids = owners.get(name) ?? [];
    if (ids.length === 0) {
      found.push({ parts: [], message: `${naming.label(name)} of ${path} is named by no part` });
    } else if (ids.length > 1) {
      found.push({
        parts: ids,
        message: `${naming.label(name)} is named by parts ${list(ids)}; it belongs to exactly one part`,
      });
    }
  }
  return found;
}

/**
 * The scenario-coverage problems of a plan against its issue: the parts own its scenarios, or,
 * when it has none, its acceptance criteria (ADR-0038).
 */
function coverageProblems(parts: readonly Part[], issue: IssueScenarios): Found[] {
  const scenarios = issue.names ?? [];
  if (scenarios.length > 0) {
    const stray = parts
      .filter((part) => part.acs.length > 0)
      .map((part) => ({
        parts: [part.id],
        message: `names ${part.acs.join(", ")}, but ${issue.path} has scenarios: a part owns scenarios, not AC ids`,
      }));
    const owned = parts.map((part) => ({ id: part.id, names: part.scenarios.map((s) => s.name) }));
    return [...stray, ...ownership(owned, scenarios, SCENARIO, issue.path)];
  }
  if (issue.names === undefined && issue.acs.length === 0) {
    return [
      {
        parts: [],
        message: `${issue.path} has no ## Acceptance scenarios and no AC-<n> under ## Proposal / ### Acceptance`,
      },
    ];
  }
  const owned = parts.map((part) => ({ id: part.id, names: part.acs }));
  return ownership(owned, issue.acs, AC, issue.path);
}

/** The pattern problems of one part; with `repo`, a code pattern's file and lines are looked up. */
function patternProblems(part: Part, repo: Repo | undefined): string[] {
  if (part.patterns === undefined) return ["has no ## Pattern section"];
  if (part.patterns.length === 0) return ["has no item under ## Pattern"];
  return part.patterns.flatMap((pattern) => {
    if (pattern.kind === "invalid") {
      return [
        `## Pattern item "${pattern.text}" is none of \`path:from-to\` and a sentence, BDK-DP-<n>: <why>, New: <reason>`,
      ];
    }
    if (pattern.kind !== "code") return [];
    const range = `${pattern.path}:${String(pattern.from)}-${String(pattern.to)}`;
    if (pattern.from < 1 || pattern.to < pattern.from) {
      return [`pattern ${range} is no line range: lines start at 1 and run forward`];
    }
    if (repo === undefined) return [];
    const file = repo(pattern.path);
    if (file === undefined) return [`pattern ${range} names a file the project does not hold`];
    if (pattern.to > file.lines) {
      return [`pattern ${range} ends past line ${String(file.lines)}, the end of the file`];
    }
    return [];
  });
}

/** The files two or more parts of one wave list, one message per file. */
function sharedFiles(parts: readonly Part[], waveOf: ReadonlyMap<string, number | null>): Found[] {
  const owners = new Map<string, string[]>();
  for (const part of parts) {
    const at = waveOf.get(part.id);
    if (at === null || at === undefined) continue;
    for (const file of part.files) {
      const key = `${String(at)}\u0000${file}`;
      owners.set(key, [...(owners.get(key) ?? []), part.id]);
    }
  }
  const found: Found[] = [];
  for (const [key, ids] of owners) {
    if (ids.length < 2) continue;
    const [at = "", file = ""] = key.split("\u0000");
    found.push({ parts: ids, message: `parts ${list(ids)} of wave ${at} both list ${file}` });
  }
  return found;
}

/**
 * The plan verifiers' shares: the parts in wave order (a part without a wave last), each costing
 * its own bytes and those of the files it lists that the project holds, cut greedily so that a
 * share and the issue stay within `maxContextTokens`. A part above the limit alone is a share.
 */
function verifyGroups(
  parts: readonly Part[],
  waveOf: ReadonlyMap<string, number | null>,
  limits: Limits,
  repo: Repo | undefined,
  issueBytes: number,
): VerifyGroup[] {
  const tokens = (bytes: number): number => Math.ceil(bytes / BYTES_PER_TOKEN);
  const base = tokens(issueBytes);
  const wave = (id: string): number => waveOf.get(id) ?? Number.MAX_SAFE_INTEGER;
  const ordered = [...parts].sort((a, b) => wave(a.id) - wave(b.id) || byId(a, b));
  const groups: { parts: string[]; tokens: number }[] = [];
  for (const part of ordered) {
    const code = part.files.reduce((sum, file) => sum + (repo?.(file)?.bytes ?? 0), 0);
    const cost = tokens(part.bytes + code);
    const last = groups.at(-1);
    if (last !== undefined && last.tokens + cost <= limits.maxContextTokens) {
      last.parts.push(part.id);
      last.tokens += cost;
    } else groups.push({ parts: [part.id], tokens: base + cost });
  }
  return groups.map((group, index) => ({ group: index + 1, ...group }));
}

/**
 * Checks the parts of one plan (any order) and the stray `.md` file names next to them; with
 * `issue`, also that the parts name each scenario of the issue, or each AC without one, exactly once;
 * with `repo`, also that a code pattern points at lines the project holds, and the verify groups
 * count the files the parts list.
 */
export function checkPlan(
  given: readonly Part[],
  strays: readonly string[],
  limits: Limits,
  issue?: IssueScenarios,
  repo?: Repo,
): Checked {
  const parts = [...given].sort(byId);
  const problems: Problem[] = [];
  const add = (check: Check, ids: readonly string[], message: string): void => {
    problems.push({ check, parts: [...ids].sort(), message });
  };

  if (parts.length === 0) add("no-parts", [], "the directory holds no part file NN.md");
  for (const name of strays) add("name", [], `${name} is not a part file; a part is NN.md`);

  const sizes = [
    ["max-tasks", "tasks", limits.maxTasks],
    ["max-files", "files", limits.maxFiles],
    ["max-bytes", "bytes", limits.maxBytes],
  ] as const;
  for (const part of parts) {
    for (const fault of part.faults) add("frontmatter", [part.id], fault);
    if (part.tasks === 0) add("no-tasks", [part.id], "has no numbered task under ## Tasks");
    const measured = { tasks: part.tasks, files: part.files.length, bytes: part.bytes };
    for (const [check, unit, limit] of sizes) {
      if (measured[unit] > limit) {
        add(
          check,
          [part.id],
          `${String(measured[unit])} ${unit}, above plan.part.${check} ${String(limit)}`,
        );
      }
    }
    for (const message of presentProblems(part)) add("present-scenario", [part.id], message);
    for (const message of patternProblems(part, repo)) add("pattern", [part.id], message);
  }
  if (issue !== undefined) {
    for (const found of coverageProblems(parts, issue)) {
      add("scenario-coverage", found.parts, found.message);
    }
  }

  const known = new Set(parts.map((part) => part.id));
  const blocked = new Set<string>();
  for (const part of parts) {
    if (part.faults.length > 0) blocked.add(part.id);
    for (const dep of part.dependsOn) {
      if (known.has(dep)) continue;
      add("unknown-dependency", [part.id], `depends-on names ${dep}, which is no part`);
      blocked.add(part.id);
    }
  }
  for (const cycle of cycles(parts, known)) {
    for (const id of cycle) blocked.add(id);
    add(
      "cycle",
      cycle,
      cycle.length === 1
        ? `part ${String(cycle[0])} depends on itself`
        : `parts ${list(cycle)} depend on each other in a cycle`,
    );
  }

  const partOf = new Map(parts.map((part) => [part.id, part]));
  const waveOf = new Map<string, number | null>();
  const wave = (id: string): number | null => {
    const done = waveOf.get(id);
    if (done !== undefined) return done;
    let result: number | null = null;
    if (!blocked.has(id)) {
      result = 1;
      for (const dep of partOf.get(id)?.dependsOn ?? []) {
        const before = wave(dep);
        if (before === null) {
          result = null;
          break;
        }
        result = Math.max(result, before + 1);
      }
    }
    waveOf.set(id, result);
    return result;
  };
  const waves: Wave[] = [];
  for (const part of parts) {
    const at = wave(part.id);
    if (at === null) continue;
    const slot = at - 1;
    waves[slot] = { wave: at, parts: [...(waves[slot]?.parts ?? []), part.id] };
  }

  for (const found of sharedFiles(parts, waveOf)) add("shared-file", found.parts, found.message);

  const order = (problem: Problem): number => CHECKS.indexOf(problem.check);
  problems.sort(
    (a, b) =>
      order(a) - order(b) ||
      (a.parts[0] ?? "").localeCompare(b.parts[0] ?? "") ||
      (a.message < b.message ? -1 : a.message > b.message ? 1 : 0),
  );

  return {
    parts: parts.map((part) => ({
      id: part.id,
      dependsOn: part.dependsOn,
      tasks: part.tasks,
      files: part.files.length,
      bytes: part.bytes,
      wave: waveOf.get(part.id) ?? null,
    })),
    waves,
    verifyGroups: verifyGroups(parts, waveOf, limits, repo, issue?.bytes ?? 0),
    problems,
  };
}
