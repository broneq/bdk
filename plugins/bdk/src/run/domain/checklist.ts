// The rules checklist of a Change, `checklist.md` (`docs/bdk/concepts/run-state.md`, "The rules
// checklist"): a table per plan part, one item per row. Pure: parsing, the definition the plan
// input hashes, and whether each item is closed for close.

/** The kind of an item: a rule of `bdk rules checklist`, a check of the plan, or the planner's own. */
export const ITEM_KINDS = ["rule", "plan", "own"] as const;
export const ITEM_STATUSES = ["open", "ok", "violation", "n/a"] as const;

export type ItemKind = (typeof ITEM_KINDS)[number];
export type ItemStatus = (typeof ITEM_STATUSES)[number];

export interface Item {
  readonly id: string;
  readonly part: string;
  readonly kind: ItemKind;
  readonly check: string;
  readonly status: ItemStatus;
  readonly evidence: string;
}

export interface Checklist {
  /** The part ids of the `## Part NN` sections, in file order. */
  readonly parts: readonly string[];
  readonly items: readonly Item[];
  /** Each line that breaks the format, with its 1-based line number. */
  readonly problems: readonly string[];
}

const SECTION = /^## Part (\d{2})\s*$/;
const HEADER = ["Item", "Kind", "Check", "Status", "Evidence"];
const DIVIDER = /^\|(\s*:?-+:?\s*\|){5}\s*$/;

/** The cells of a table row, `\|` kept as a pipe inside a cell. */
function cells(line: string): string[] {
  const inner = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return inner.split(/(?<!\\)\|/).map((cell) => cell.trim().replaceAll("\\|", "|"));
}

function isKind(value: string): value is ItemKind {
  return (ITEM_KINDS as readonly string[]).includes(value);
}

function isStatus(value: string): value is ItemStatus {
  return (ITEM_STATUSES as readonly string[]).includes(value);
}

/** Parses `checklist.md`; a broken row is a problem and stays out of the items. */
export function parseChecklist(text: string): Checklist {
  const parts: string[] = [];
  const items: Item[] = [];
  const problems: string[] = [];
  const seen = new Set<string>();
  let part: string | undefined;
  text.split(/\r?\n/).forEach((line, index) => {
    const at = `line ${String(index + 1)}`;
    const section = SECTION.exec(line);
    if (section !== null) {
      part = section[1] ?? "";
      if (parts.includes(part)) problems.push(`${at}: a second section for part ${part}`);
      parts.push(part);
      return;
    }
    if (line.startsWith("## ")) {
      part = undefined;
      problems.push(`${at}: a section heading must be "## Part NN"`);
      return;
    }
    if (!line.trimStart().startsWith("|")) return;
    if (DIVIDER.test(line)) return;
    const row = cells(line);
    if (row.join("|") === HEADER.join("|")) return;
    if (part === undefined) {
      problems.push(`${at}: a row outside a "## Part NN" section`);
      return;
    }
    if (row.length !== HEADER.length) {
      problems.push(
        `${at}: a row needs 5 cells (${HEADER.join(", ")}), found ${String(row.length)}`,
      );
      return;
    }
    const [id = "", kind = "", check = "", status = "", evidence = ""] = row;
    const wrong: string[] = [];
    if (!id.startsWith(`${part}.`) || id.length <= part.length + 1) {
      wrong.push(`item id ${JSON.stringify(id)} must start with "${part}."`);
    } else if (seen.has(id)) wrong.push(`item ${id} is listed twice`);
    if (!isKind(kind))
      wrong.push(`kind ${JSON.stringify(kind)} must be one of ${ITEM_KINDS.join(", ")}`);
    if (check === "") wrong.push("the check is empty");
    if (!isStatus(status)) {
      wrong.push(`status ${JSON.stringify(status)} must be one of ${ITEM_STATUSES.join(", ")}`);
    } else if (status !== "open" && evidence === "") {
      wrong.push(`status ${status} needs its evidence`);
    }
    if (wrong.length > 0 || !isKind(kind) || !isStatus(status)) {
      problems.push(`${at}: ${wrong.join("; ")}`);
      return;
    }
    seen.add(id);
    items.push({ id, part, kind, check, status, evidence });
  });
  return { parts, items, problems };
}

/**
 * What the plan input hashes of the checklist: each item's id, kind and check, not its status or
 * evidence, so conform filling the items leaves the plan current. An unparsable file is its text.
 */
export function checklistDefinition(text: string): string {
  const parsed = parseChecklist(text);
  if (parsed.problems.length > 0) return text;
  return parsed.items.map((item) => `${item.id}\t${item.kind}\t${item.check}`).join("\n");
}

/** A finding of a review round that names an item, as far as closing the item goes. */
export interface ItemFinding {
  readonly id: string;
  readonly item: string;
  readonly level: string | null;
  readonly decision: string | null;
}

export interface ItemState extends Item {
  /** The finding whose judge level or triage decision settles the item, when there is one. */
  readonly decidedBy: string | null;
  /** Closed: `ok` or `n/a`, or an `open` or `violation` item a finding decided. */
  readonly closed: boolean;
}

/**
 * Whether each item is closed. An `open` or `violation` item is closed by a finding naming it that
 * the judge levelled `not-a-problem` or triage decided `accept` or `defer`; a `fix` decision is
 * not one: the fix part's conform sets the item again.
 */
export function itemStates(items: readonly Item[], findings: readonly ItemFinding[]): ItemState[] {
  return items.map((item) => {
    if (item.status === "ok" || item.status === "n/a") {
      return { ...item, decidedBy: null, closed: true };
    }
    const decided = findings.find(
      (finding) =>
        finding.item === item.id &&
        (finding.level === "not-a-problem" ||
          finding.decision === "accept" ||
          finding.decision === "defer"),
    );
    return { ...item, decidedBy: decided?.id ?? null, closed: decided !== undefined };
  });
}

/** The parts of the plan without a section, and the sections without a plan part. */
export function partProblems(sections: readonly string[], planParts: readonly string[]): string[] {
  return [
    ...planParts
      .filter((part) => !sections.includes(part))
      .map((part) => `plan/parts/${part}.md has no "## Part ${part}" section`),
    ...sections
      .filter((part) => !planParts.includes(part))
      .map((part) => `"## Part ${part}" names no plan part plan/parts/${part}.md`),
  ];
}
