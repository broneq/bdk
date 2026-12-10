// The resume table of "How `bdk run status` derives the stage" (`docs/bdk/concepts/run-state.md`) as pure rules: what a
// Change's run files say, in, and the open stage, out. The store gathers the snapshot.

export const STAGES = [
  "intake",
  "design",
  "plan",
  "execute",
  "auto-review",
  "close",
  "done",
] as const;
export type Stage = (typeof STAGES)[number];

export const STEPS = [
  "stale-after-execute",
  "first-round",
  "repeat-round",
  "triage",
  "fix",
  "spec-conformance",
  "pr",
] as const;
export type Step = (typeof STEPS)[number];

export const PART_STATUSES = ["pending", "done", "blocked"] as const;
export type PartStatus = (typeof PART_STATUSES)[number];

export interface Part {
  readonly id: string;
  readonly status: PartStatus;
  readonly attempts: number;
  readonly reason: string | null;
}

/** A wave of execute with its wave check state (docs/bdk/concepts/run-state.md, "Execute"). */
export interface Wave {
  readonly n: number;
  readonly status: PartStatus;
}

/**
 * The last numbered report of a verify loop, by its file name; `pass` is its `verdict`. `stale`
 * says why the input it recorded no longer matches the run files (ADR-0031), null when it does or
 * when it recorded none.
 */
export interface Report {
  readonly name: string;
  readonly pass: boolean;
  readonly stale: string | null;
}

/**
 * The publication record of a stage (ADR-0041): `design/published.md` or `plan/published.md`,
 * written when the stage published its result to the tracker, or rebuilt it from there. `stale`
 * says why the input it recorded no longer matches the run files, null when it does.
 */
export interface Published {
  readonly file: string;
  readonly stale: string | null;
}

/** A run file that counts as missing because its input changed, and why. */
export interface Stale {
  readonly file: string;
  readonly why: string;
}

export interface Round {
  readonly n: number;
  readonly report: boolean;
}

/** What the folded findings log of one review round says (the `findings` slice folds it). */
export interface Fold {
  /** Findings whose latest level is `blocker` and that have no decision. */
  readonly blockers: number;
  /** Findings whose latest decision is `fix`. */
  readonly fixes: number;
}

/** What the files of one Change say, gathered by the store. */
export interface ChangeSnapshot {
  /** The sections of the local copy `issue.md`, undefined when it does not exist. */
  readonly issue:
    | {
        readonly proposal: boolean;
        /** An `AC-<n>` bullet that is not struck under `## Proposal` / `### Acceptance`. */
        readonly acceptance: boolean;
        readonly scenarios: boolean;
        readonly decisions: boolean;
      }
    | undefined;
  /** `design/published.md`: the design (or the spec of a Change without one) is published. */
  readonly designPublished: Published | undefined;
  /** `plan/published.md`: the plan is published. */
  readonly planPublished: Published | undefined;
  /** `design/split.json` exists: the Change was split into sub-issues at the end of its design. */
  readonly split: boolean;
  /** The part files in `plan/parts/`. */
  readonly planParts: number;
  readonly designVerify: Report | undefined;
  readonly planVerify: Report | undefined;
  readonly parts: readonly Part[];
  /** The waves `state.json` names, in ascending order. */
  readonly waves: readonly Wave[];
  /** Round directories in ascending order. */
  readonly rounds: readonly Round[];
  /** The last round's `findings.jsonl`, folded. */
  readonly lastRound: Fold;
  /** The `verdict` of `close/spec-conformance.md` is `pass`: undefined when the file is missing. */
  readonly specConformance: boolean | undefined;
  readonly pr: boolean;
}

export interface Derived {
  readonly stage: Stage;
  readonly step: Step | null;
  readonly row: number | null;
  readonly round: number | null;
  readonly reason: string;
  /** The files that count as missing because their input changed, in stage order. */
  readonly stale: readonly Stale[];
}

/** The level-2 headings of a Markdown text outside fenced code blocks, trimmed. */
export function sections(text: string): Set<string> {
  const found = new Set<string>();
  let fenced = false;
  for (const line of text.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    const match = fenced ? null : /^##\s+(.+?)\s*#*\s*$/.exec(line);
    if (match?.[1] !== undefined) found.add(match[1].toLowerCase());
  }
  return found;
}

/**
 * Whether the issue body holds an acceptance criterion: an `AC-<n>` bullet under `## Proposal` /
 * `### Acceptance` that is not struck (`~~AC-3`, dropped).
 */
export function hasAcceptance(text: string): boolean {
  let fenced = false;
  let level2 = "";
  let level3 = "";
  for (const line of text.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    if (fenced) continue;
    const heading = /^(#{2,3})\s+(.+?)\s*#*\s*$/.exec(line);
    if (heading?.[1] === "##") [level2, level3] = [heading[2]?.toLowerCase() ?? "", ""];
    else if (heading?.[1] === "###") level3 = heading[2]?.toLowerCase() ?? "";
    else if (level2 === "proposal" && level3 === "acceptance" && /^[-*]\s+AC-[1-9]\d*\b/.test(line))
      return true;
  }
  return false;
}

/** The parts of a Change: every plan part and every part `state.json` names, in id order. */
export function mergeParts(planIds: readonly string[], states: readonly Part[]): Part[] {
  const byId = new Map(states.map((part) => [part.id, part]));
  const ids = [...new Set([...planIds, ...byId.keys()])].sort();
  return ids.map((id) => byId.get(id) ?? { id, status: "pending", attempts: 0, reason: null });
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function stage(
  name: Stage,
  row: number,
  reason: string,
  step: Step | null = null,
  round: number | null = null,
  stale: readonly Stale[] = [],
): Derived {
  return { stage: name, step, row, round, reason, stale };
}

/**
 * The stale files of a Change (ADR-0031): a report or publication record whose input changed, and
 * every file after it, since a stale file counts as missing. A current publication record stands
 * for its stage: the verifier report before it is not checked, so a run rebuilt from the tracker
 * (ADR-0041) does not verify again what was published. Once a review round exists the review owns
 * `issue.md` (a fix part corrects a scenario in it), so nothing before it is checked any more.
 */
function staleFiles(change: ChangeSnapshot): Stale[] {
  if (change.rounds.length > 0) return [];
  const found: Stale[] = [];
  let why: string | null = null;
  const check = (file: string, own: string | null): void => {
    why = own ?? why;
    if (why !== null) found.push({ file, why });
  };
  const stage = (dir: string, report: Report | undefined, record: Published | undefined): void => {
    const current = record?.stale === null && why === null;
    if (report !== undefined && !current) check(`${dir}/${report.name}`, report.stale);
    if (record !== undefined) check(record.file, record.stale);
  };
  stage("design", change.designVerify, change.designPublished);
  stage("plan", change.planVerify, change.planPublished);
  return found;
}

/** The resume table: rows checked in order, the first match wins; no match is `done`. */
export function derive(change: ChangeSnapshot): Derived {
  const { issue } = change;
  if (issue === undefined) return stage("intake", 1, "no issue.md");
  if (!issue.proposal) return stage("intake", 1, "issue.md has no ## Proposal");

  const stale = staleFiles(change);
  const isStale = (file: string | undefined): Stale | undefined =>
    stale.find((each) => each.file === file);
  const [first] = stale;
  const committed = change.parts.filter((part) => part.status === "done");
  if (first !== undefined && committed.length > 0) {
    const atPlan = first.file.startsWith("plan/");
    const ids = committed.map((part) => part.id).join(", ");
    return stage(
      atPlan ? "plan" : "design",
      atPlan ? 3 : 2,
      `${first.file} is stale (${first.why}) after ${plural(committed.length, "committed part")} (${ids}): revert the branch or start a new Change`,
      "stale-after-execute",
      null,
      stale,
    );
  }
  const at = (name: Stage, row: number, reason: string): Derived =>
    stage(name, row, reason, null, null, stale);

  const plan = change.planVerify;
  const planRecord = change.planPublished;
  const planRows = (): Derived | undefined => {
    if (planRecord !== undefined && isStale(planRecord.file) === undefined) return undefined;
    if (change.planParts === 0) return at("plan", 3, "no plan part in plan/parts/");
    if (plan === undefined) return at("plan", 3, "no plan/verify-N.md");
    const planStale = isStale(`plan/${plan.name}`);
    if (planStale !== undefined)
      return at("plan", 3, `${planStale.file} is stale: ${planStale.why}`);
    if (!plan.pass) return at("plan", 3, `plan/${plan.name} does not pass`);
    const recordStale = isStale(planRecord?.file);
    if (recordStale !== undefined)
      return at("plan", 3, `${recordStale.file} is stale: ${recordStale.why}`);
    return at("plan", 3, "the plan is not published");
  };

  const design = change.designVerify;
  const designFile = design === undefined ? undefined : `design/${design.name}`;
  const record = change.designPublished;
  // A Change without a design goes straight to the plan (ADR-0038): its parts own its AC-n.
  const designed = issue.scenarios || issue.decisions || design !== undefined;
  // An issue without acceptance criteria has nothing to plan from: the design grills them (ADR-0040).
  if (!designed && !issue.acceptance)
    return at("design", 2, "issue.md has no acceptance criteria (AC-<n>)");
  if (!designed) return planRows() ?? afterPlan(change, stale);
  if (record === undefined || isStale(record.file) !== undefined) {
    if (!issue.decisions) return at("design", 2, "issue.md has no ## Key decisions");
    if (design === undefined) return at("design", 2, "no design/verify-N.md");
    const designStale = isStale(designFile);
    if (designStale !== undefined)
      return at("design", 2, `${designStale.file} is stale: ${designStale.why}`);
    if (!design.pass) return at("design", 2, `design/${design.name} does not pass`);
    const recordStale = isStale(record?.file);
    if (recordStale !== undefined)
      return at("design", 2, `${recordStale.file} is stale: ${recordStale.why}`);
    return at("design", 2, "the design is not published");
  }
  if (change.split) {
    return {
      stage: "done",
      step: null,
      row: null,
      round: null,
      reason: "split into sub-issues",
      stale,
    };
  }

  const planned = planRows();
  if (planned !== undefined) return planned;
  return afterPlan(change, stale);
}

/** The rows after a passing plan: execute, the review rounds and close. */
function afterPlan(change: ChangeSnapshot, stale: readonly Stale[]): Derived {
  const open = change.parts.filter((part) => part.status !== "done");
  if (open.length > 0) {
    const blocked = open.filter((part) => part.status === "blocked").length;
    const tail = blocked > 0 ? `, ${String(blocked)} blocked` : "";
    return stage(
      "execute",
      4,
      `${String(open.length)} of ${plural(change.parts.length, "part")} not done${tail}`,
    );
  }
  const wave = change.waves.find((each) => each.status !== "done");
  if (wave !== undefined) {
    const what = wave.status === "blocked" ? "blocked" : "not done";
    return stage("execute", 4, `wave ${String(wave.n)} ${what}`);
  }

  const last = change.rounds.at(-1);
  if (last === undefined) return stage("auto-review", 5, "no review round yet", "first-round", 1);
  const crashed = change.rounds.find((round) => !round.report);
  if (crashed !== undefined) {
    const dir = `review/round-${String(crashed.n)}/`;
    return stage("auto-review", 6, `${dir} has no review.md`, "repeat-round", crashed.n);
  }
  const dir = `review/round-${String(last.n)}`;
  if (change.lastRound.blockers > 0) {
    const what = plural(change.lastRound.blockers, "blocker");
    return stage("auto-review", 7, `${dir}: ${what} without a decision`, "triage", last.n);
  }
  if (change.lastRound.fixes > 0) {
    const what = plural(change.lastRound.fixes, "finding");
    return stage("auto-review", 8, `${dir}: ${what} to fix`, "fix", last.n);
  }

  if (change.specConformance === undefined)
    return stage("close", 9, "no close/spec-conformance.md", "spec-conformance");
  if (!change.specConformance)
    return stage("close", 9, "close/spec-conformance.md does not pass", "spec-conformance");
  if (!change.pr) return stage("close", 9, "no close/pr.md", "pr");
  return { stage: "done", step: null, row: null, round: null, reason: "PR opened", stale };
}
