// The format of an issue body (`docs/bdk/concepts/tracker-specs.md`, "The issue body") as pure
// rules: the problems a deterministic check finds before a paid verifier pass, the acceptance
// criteria, and which of them changed against the last synced body without a scope-log entry
// (ADR-0031).

export interface BodyProblem {
  /** Where in the body: a heading path such as `## Acceptance scenarios / ### Empty range`. */
  readonly where: string;
  readonly message: string;
}

export interface Ac {
  readonly id: string;
  /** The bullet as written, without its `- `, whitespace collapsed. */
  readonly text: string;
}

export interface AcChange {
  readonly id: string;
  /** The bullet in the last synced body; null for an AC it did not hold. */
  readonly before: string | null;
  /** The bullet in `issue.md` now; null for an AC it no longer holds. */
  readonly after: string | null;
  /** A scope-log entry after the last published design names the AC. */
  readonly logged: boolean;
}

const SECTIONS = ["proposal", "user experience", "acceptance scenarios", "key decisions"] as const;
const TITLES = ["Proposal", "User experience", "Acceptance scenarios", "Key decisions"];
const AC_BULLET = /^[-*]\s+(?:~~)?(AC-[1-9]\d*)\b/;
const STEP = /^(?:[-*]\s+)?(WHEN|AND|THEN)\b/;

interface Line {
  readonly n: number;
  readonly text: string;
}

/** The lines outside fenced code blocks, numbered from 1. */
function lines(body: string): Line[] {
  const out: Line[] = [];
  let fenced = false;
  body.split("\n").forEach((text, i) => {
    if (/^\s*(```|~~~)/.test(text)) {
      fenced = !fenced;
      return;
    }
    if (!fenced) out.push({ n: i + 1, text: text.trimEnd() });
  });
  return out;
}

interface Section {
  readonly title: string;
  readonly lines: readonly Line[];
}

/** The sections of `level` (2 or 3) of `source`, each with the lines below its heading. */
function sectionsOf(source: readonly Line[], level: 2 | 3): Section[] {
  const heading = level === 2 ? /^##\s+(.+?)\s*#*$/ : /^###\s+(.+?)\s*#*$/;
  const out: { title: string; lines: Line[] }[] = [];
  for (const line of source) {
    const match = heading.exec(line.text);
    if (match?.[1] !== undefined) out.push({ title: match[1], lines: [] });
    else out.at(-1)?.lines.push(line);
  }
  return out;
}

const collapse = (text: string): string => text.replace(/\s+/g, " ").trim();

function acceptanceSection(body: string): Section | undefined {
  const proposal = sectionsOf(lines(body), 2).find((s) => s.title.toLowerCase() === "proposal");
  if (proposal === undefined) return undefined;
  return sectionsOf(proposal.lines, 3).find((s) => s.title.toLowerCase() === "acceptance");
}

/** The acceptance criteria under `## Proposal` / `### Acceptance`, in order. */
export function acceptance(body: string): Ac[] {
  return (acceptanceSection(body)?.lines ?? []).flatMap((line) => {
    const id = AC_BULLET.exec(line.text)?.[1];
    return id === undefined ? [] : [{ id, text: collapse(line.text.replace(/^[-*]\s+/, "")) }];
  });
}

function scenarioProblems(section: Section): BodyProblem[] {
  const where = "## Acceptance scenarios";
  const lead = section.lines.filter((line) => line.text.trim() !== "");
  const scenarios = sectionsOf(section.lines, 3);
  if (scenarios.length === 0) {
    const text = lead.map((line) => line.text.trim()).join(" ");
    if (text === "None." || text === "Split into sub-issues.") return [];
    return [
      {
        where,
        message: "holds no ### scenario, and is not `None.` or `Split into sub-issues.`",
      },
    ];
  }
  const problems: BodyProblem[] = [];
  const seen = new Set<string>();
  for (const scenario of scenarios) {
    const at = `${where} / ### ${scenario.title}`;
    if (seen.has(scenario.title))
      problems.push({ where: at, message: "a second scenario with this name" });
    seen.add(scenario.title);
    const steps = scenario.lines.flatMap((line) => STEP.exec(line.text.trim())?.[1] ?? []);
    const when = steps.indexOf("WHEN");
    const then = steps.lastIndexOf("THEN");
    if (when === -1) problems.push({ where: at, message: "no WHEN line" });
    if (then === -1) problems.push({ where: at, message: "no THEN line" });
    else if (when !== -1 && then < when)
      problems.push({ where: at, message: "its THEN comes before its WHEN" });
  }
  return problems;
}

function acceptanceProblems(body: string): BodyProblem[] {
  const section = acceptanceSection(body);
  if (section === undefined) return [];
  const where = "## Proposal / ### Acceptance";
  const problems: BodyProblem[] = [];
  const seen = new Set<string>();
  for (const line of section.lines) {
    if (!/^[-*]\s+/.test(line.text)) continue;
    const id = AC_BULLET.exec(line.text)?.[1];
    if (id === undefined) {
      problems.push({ where, message: `line ${String(line.n)}: a bullet without its AC-<n> id` });
      continue;
    }
    if (seen.has(id)) problems.push({ where, message: `${id} twice` });
    seen.add(id);
  }
  return problems;
}

/** What breaks the format of an issue body: headings, AC ids and the scenario form. */
export function bodyProblems(body: string): BodyProblem[] {
  const top = sectionsOf(lines(body), 2);
  const known = top.filter((s) => (SECTIONS as readonly string[]).includes(s.title.toLowerCase()));
  const problems: BodyProblem[] = [];
  if (!known.some((s) => s.title.toLowerCase() === "proposal"))
    problems.push({ where: "issue.md", message: "no ## Proposal heading" });
  const order = known.map((s) => SECTIONS.indexOf(s.title.toLowerCase() as never));
  const twice = SECTIONS.filter((_, i) => order.filter((each) => each === i).length > 1);
  for (const name of twice)
    problems.push({
      where: "issue.md",
      message: `the ## ${TITLES[SECTIONS.indexOf(name)] ?? name} heading twice`,
    });
  if (twice.length === 0 && order.some((each, i) => i > 0 && each < (order[i - 1] ?? 0)))
    problems.push({
      where: "issue.md",
      message:
        "the level-2 headings are out of order: ## Proposal, ## User experience, ## Acceptance scenarios, ## Key decisions",
    });
  problems.push(...acceptanceProblems(body));
  const scenarios = known.find((s) => s.title.toLowerCase() === "acceptance scenarios");
  if (scenarios !== undefined) problems.push(...scenarioProblems(scenarios));
  return problems;
}

/**
 * The AC ids the scope-log entries numbered above `after` name in their `- AC:` line, of the
 * entries the user decided (`- By: user`): an open `By: needs-user` entry is a question, not a
 * decision.
 */
export function loggedAcs(scopeLog: string, after: number): Set<string> {
  const ids = new Set<string>();
  const entries = scopeLog.split(/^(?=##\s+SL-)/m);
  for (const entry of entries) {
    const n = Number(/^##\s+SL-([1-9]\d*)\b/.exec(entry)?.[1] ?? 0);
    if (n <= after || !/^[-*]\s+By:\s*user\s*$/m.test(entry)) continue;
    const acs = /^[-*]\s+AC:\s*(.*)$/m.exec(entry)?.[1] ?? "";
    for (const id of acs.match(/AC-[1-9]\d*/g) ?? []) ids.add(id);
  }
  return ids;
}

/**
 * The ACs of `now` that differ from `base`, the spec last published as the design; none when `base`
 * holds no AC.
 */
export function changedAcs(base: string, now: string, logged: ReadonlySet<string>): AcChange[] {
  const before = new Map(acceptance(base).map((ac) => [ac.id, ac.text]));
  if (before.size === 0) return [];
  const after = new Map(acceptance(now).map((ac) => [ac.id, ac.text]));
  const ids = [...new Set([...before.keys(), ...after.keys()])].sort(
    (a, b) => Number(a.slice(3)) - Number(b.slice(3)),
  );
  return ids.flatMap((id) => {
    const was = before.get(id) ?? null;
    const is = after.get(id) ?? null;
    return was === is ? [] : [{ id, before: was, after: is, logged: logged.has(id) }];
  });
}

/** The last entry of a scope log as `SL-<n>`, or `none` without one. */
export function lastScopeLog(scopeLog: string): string {
  const numbers = [...scopeLog.matchAll(/^##\s+SL-([1-9]\d*)\b/gm)].map((match) =>
    Number(match[1]),
  );
  return numbers.length === 0 ? "none" : `SL-${String(Math.max(...numbers))}`;
}
