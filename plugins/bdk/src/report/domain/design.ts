// The design summary page of a Change (#562, ADR-0044): what `issue.md` says after the design
// stage - its intent, acceptance criteria, scenarios, key decisions, risks, living documentation
// and a proposed split - with the last design verification and the publication. Top down, so its
// first screen is enough to decide whether to plan: the counts and the verdict, what stops the
// design, the intent, the decisions taken without the user, the scope changes, the risks and the
// verifier's remarks; then the criteria, the decisions, the living documentation, the split and
// last the scenarios, collapsed. Pure.

import {
  card,
  cards,
  itemsList,
  next,
  plural,
  publishedStat,
  shell,
  stat,
  stats,
} from "./layout.ts";
import type { IssueMeta } from "./layout.ts";
import { escape, inline, markdown } from "./markdown.ts";
import type { VerifyReport } from "./page.ts";

/** A `###` block of a `##` section: its heading and its body. */
export interface Block {
  readonly title: string;
  readonly body: string;
}

/** An `AC-<n>` of `### Acceptance`; struck when the scope dropped it. */
export interface Criterion {
  readonly id: string;
  readonly text: string;
  readonly struck: boolean;
}

/** A line of the design that a reader must see before planning, under the block that holds it. */
export interface Flag {
  readonly kind: "Decided without the user" | "Scope changed by the user" | "Deviation";
  readonly text: string;
  /** The decision or scenario heading the line is under, e.g. `D2: Command toolkit`. */
  readonly under: string;
}

/** What `issue.md` holds of the design. */
export interface DesignShape {
  readonly intent: string | undefined;
  readonly criteria: readonly Criterion[];
  readonly scenarios: readonly Block[];
  /** `## Acceptance scenarios` says only `Split into sub-issues.` */
  readonly splitScenarios: boolean;
  readonly decisions: readonly Block[];
  readonly risks: readonly string[];
  /** The bullets of `### Living documentation`, `ADR: ...`, `Module map: ...`, `Glossary: ...`. */
  readonly living: readonly string[];
  readonly userExperience: string | undefined;
  readonly flags: readonly Flag[];
}

/** A piece of `design/split.json`. */
export interface SplitPiece {
  readonly key: string;
  readonly title: string;
  readonly design: string;
  readonly blockedBy: readonly string[];
}

export interface DesignPage {
  readonly change: string;
  readonly issue: IssueMeta;
  readonly shape: DesignShape;
  /** The pieces of `design/split.json`; undefined without one. */
  readonly split: readonly SplitPiece[] | undefined;
  /** The last design verification report; undefined before the first. */
  readonly verify: VerifyReport | undefined;
  /** The URL of the `BDK design` comment, `design/published.md`. */
  readonly published: string | undefined;
  /** The scope-log entries waiting for the user (`By: needs-user`, not answered). */
  readonly needsUser: readonly string[];
}

/** The `##` sections of a Markdown text, each split into the text before its first `###` and its `###` blocks. */
function outline(text: string): Map<string, { lead: string; blocks: Block[] }> {
  const out = new Map<string, { lead: string[]; blocks: { title: string; lines: string[] }[] }>();
  let section: { lead: string[]; blocks: { title: string; lines: string[] }[] } | undefined;
  let fence = false;
  for (const line of text.replace(/\r\n?/g, "\n").split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) fence = !fence;
    const h2 = fence ? null : /^##\s+(.*?)\s*$/.exec(line);
    const h3 = fence ? null : /^###\s+(.*?)\s*$/.exec(line);
    if (h2 !== null) {
      section = { lead: [], blocks: [] };
      if (!out.has(h2[1] ?? "")) out.set(h2[1] ?? "", section);
    } else if (h3 !== null && section !== undefined) {
      section.blocks.push({ title: h3[1] ?? "", lines: [] });
    } else if (section !== undefined) {
      const block = section.blocks.at(-1);
      (block === undefined ? section.lead : block.lines).push(line);
    }
  }
  return new Map(
    [...out].map(([title, { lead, blocks }]) => [
      title,
      {
        lead: lead.join("\n").trim(),
        blocks: blocks.map((block) => ({
          title: block.title,
          body: block.lines.join("\n").trim(),
        })),
      },
    ]),
  );
}

/** Top-level bullets of a body, continuation lines joined, without a `None.` item. */
function bullets(body: string): string[] {
  const items: string[] = [];
  for (const line of body.split("\n")) {
    const item = /^[-*+]\s+(.*?)\s*$/.exec(line)?.[1];
    if (item !== undefined) items.push(item);
    else if (/^\s+\S/.test(line) && items.length > 0) {
      items[items.length - 1] = `${items.at(-1) ?? ""} ${line.trim()}`;
    }
  }
  return items.filter((item) => !/^none\.?$/i.test(item));
}

const FLAG =
  /^\s*(?:[-*+]\s+)?(Decided without the user|Scope changed by the user|Deviation):\s*(.*?)\s*$/;

/** The design as `issue.md` holds it. */
export function designShape(issue: string): DesignShape {
  const sections = outline(issue);
  const proposal = sections.get("Proposal");
  const block = (title: string): string | undefined =>
    proposal?.blocks.find((each) => each.title === title)?.body;
  const intent = block("Intent");
  const criteria = bullets(block("Acceptance") ?? "").flatMap((item): Criterion[] => {
    const match = /^(~~)?\s*(AC-\d+)\s*:?\s*(.*?)\s*(~~)?$/.exec(item);
    if (match === null) return [];
    return [{ id: match[2] ?? "", text: match[3] ?? "", struck: match[1] === "~~" }];
  });
  const scenarioSection = sections.get("Acceptance scenarios");
  const decisionSection = sections.get("Key decisions");
  const named = (title: string): Block | undefined =>
    decisionSection?.blocks.find((each) => each.title === title);
  const decisions = (decisionSection?.blocks ?? []).filter((each) => /^D\d+\b/.test(each.title));
  const flags: Flag[] = [];
  for (const each of [...(scenarioSection?.blocks ?? []), ...decisions]) {
    for (const line of each.body.split("\n")) {
      const match = FLAG.exec(line);
      if (match !== null) {
        flags.push({ kind: match[1] as Flag["kind"], text: match[2] ?? "", under: each.title });
      }
    }
  }
  return {
    intent: intent === undefined || intent === "" ? undefined : intent,
    criteria,
    scenarios: scenarioSection?.blocks ?? [],
    splitScenarios: /^split into sub-issues\.?$/i.test(scenarioSection?.lead ?? ""),
    decisions,
    risks: bullets(named("Risks")?.body ?? ""),
    living: bullets(named("Living documentation")?.body ?? ""),
    userExperience: sections.has("User experience")
      ? [
          sections.get("User experience")?.lead ?? "",
          ...(sections.get("User experience")?.blocks ?? []).map(
            (each) => `### ${each.title}\n\n${each.body}`,
          ),
        ]
          .filter((text) => text !== "")
          .join("\n\n")
      : undefined,
    flags,
  };
}

/** The ids of scope-log entries `By: needs-user` that no later entry answers. */
export function openScopeEntries(log: string): string[] {
  const entries = [...log.matchAll(/^##\s+(SL-\d+)[^\n]*\n([\s\S]*?)(?=^##\s|(?![\s\S]))/gm)];
  const answered = new Set(
    entries.flatMap((entry) =>
      [...(entry[2] ?? "").matchAll(/Answers:\s*(SL-\d+)/g)].map((m) => m[1] ?? ""),
    ),
  );
  return entries
    .filter(
      (entry) =>
        /^\s*-\s*By:\s*needs-user\b/m.test(entry[2] ?? "") && !answered.has(entry[1] ?? ""),
    )
    .map((entry) => entry[1] ?? "");
}

const ADR = /^ADR:\s*/;

function topStats(page: DesignPage): string {
  const { shape, verify } = page;
  const tiles = [
    stat("acceptance criteria", String(shape.criteria.filter((each) => !each.struck).length)),
    stat(
      "scenarios",
      shape.splitScenarios ? "split" : String(shape.scenarios.length),
      shape.scenarios.length === 0 && !shape.splitScenarios ? "bad" : "",
    ),
    stat(
      "key decisions",
      String(shape.decisions.length),
      shape.decisions.length === 0 ? "bad" : "",
    ),
    stat("ADRs proposed", String(shape.living.filter((item) => ADR.test(item)).length)),
  ];
  if (page.split !== undefined) tiles.push(stat("sub-issues", String(page.split.length)));
  if (shape.flags.length > 0) {
    tiles.push(
      stat(
        "decided without the user",
        String(shape.flags.filter((flag) => flag.kind === "Decided without the user").length),
        "warn",
      ),
    );
  }
  if (verify === undefined) tiles.push(stat("verification", "none yet", "warn"));
  else {
    const tone = verify.verdict === "pass" ? "good" : verify.verdict === "fail" ? "bad" : "warn";
    tiles.push(
      stat(`verification, ${verify.path}`, escape(verify.verdict ?? "unknown"), tone),
      stat(
        "blocking remarks",
        String(verify.mustAddress.length),
        verify.mustAddress.length > 0 ? "bad" : "good",
      ),
      stat("non-blocking remarks", String(verify.shouldConsider.length)),
    );
  }
  tiles.push(publishedStat(page.published));
  return stats(tiles);
}

/** Whether the design is ready to plan, and else what stops it. */
function nextLine(page: DesignPage): string {
  const change = escape(page.change);
  const { shape } = page;
  const stops: string[] = [];
  if (shape.scenarios.length === 0 && !shape.splitScenarios) stops.push("no acceptance scenarios");
  if (shape.decisions.length === 0) stops.push("no key decisions");
  if (page.needsUser.length > 0) {
    stops.push(
      `${page.needsUser.map(escape).join(", ")} in <code>scope-log.md</code> ${page.needsUser.length === 1 ? "waits" : "wait"} for the user`,
    );
  }
  if (page.verify === undefined) stops.push("not verified yet");
  else if (page.verify.verdict !== "pass") {
    stops.push(`the last verification says ${escape(page.verify.verdict ?? "nothing")}`);
  }
  if (stops.length > 0) {
    return next(
      "bad",
      `Not ready: ${stops.join("; ")}. <code>/bdk:design ${change}</code> continues the design.`,
    );
  }
  if (page.published === undefined) {
    return next(
      "warn",
      `Verified, not published: <code>/bdk:design ${change}</code> publishes it.`,
    );
  }
  if (page.split !== undefined) {
    return next(
      "good",
      `Ready: split into ${plural(page.split.length, "sub-issue")}; plan each with <code>/bdk:plan ${change}-&lt;key&gt;</code>, or design a <code>full</code> one with <code>/bdk:design ${change}-&lt;key&gt;</code>.`,
    );
  }
  return next(
    "good",
    `Ready: <code>/bdk:plan ${change}</code> approves the design and plans it; <code>/bdk:design ${change} &lt;request&gt;</code> changes it.`,
  );
}

function firstScreen(page: DesignPage): string {
  const { shape, verify } = page;
  const list: string[] = [];
  const flagged = (kind: Flag["kind"]): string[] =>
    shape.flags
      .filter((flag) => flag.kind === kind)
      .map((flag) => `**${flag.under}**: ${flag.text}`);
  const without = flagged("Decided without the user");
  const scope = [...flagged("Scope changed by the user"), ...flagged("Deviation")];
  if (without.length > 0) list.push(card("Decided without the user", itemsList(without, inline)));
  if (scope.length > 0) list.push(card("Scope changes and deviations", itemsList(scope, inline)));
  list.push(card("Risks", itemsList(shape.risks, inline)));
  if (verify !== undefined) {
    list.push(
      card(
        "Blocking remarks",
        itemsList(verify.mustAddress, inline),
        verify.mustAddress.length > 0,
      ),
      card("Non-blocking remarks", itemsList(verify.shouldConsider, inline)),
    );
  }
  return [
    `<section id="intent"><h2>Intent</h2>`,
    shape.intent === undefined
      ? `<p class="none">No <code>### Intent</code> in <code>issue.md</code>.</p>`
      : `<div class="md">${markdown(shape.intent)}</div>`,
    `</section>`,
    cards("risks", "Risks and choices", list),
  ].join("\n");
}

function criteriaSection(shape: DesignShape): string {
  const body =
    shape.criteria.length === 0
      ? `<p class="none">The issue states no acceptance criteria.</p>`
      : `<ul class="ac">${shape.criteria
          .map((each) => {
            const text = `<b>${escape(each.id)}</b> ${inline(each.text)}`;
            return `<li>${each.struck ? `<del>${text}</del> <span class="badge st-deleted">dropped</span>` : text}</li>`;
          })
          .join("")}</ul>`;
  return `<section id="criteria"><h2>Acceptance criteria</h2>${body}</section>`;
}

function blocks(list: readonly Block[], open: boolean): string {
  return list
    .map(
      (each) =>
        `<details class="item"${open ? " open" : ""}><summary><b>${inline(each.title)}</b></summary><div class="md">${markdown(each.body)}</div></details>`,
    )
    .join("\n");
}

function decisionSection(shape: DesignShape): string {
  const body =
    shape.decisions.length === 0
      ? `<p class="none">No key decision yet.</p>`
      : blocks(shape.decisions, false);
  return `<section id="decisions"><h2>Key decisions</h2>${body}</section>`;
}

function livingSection(shape: DesignShape): string {
  return `<section id="living"><h2>Living documentation</h2><p class="legend">What the change does to the ADRs, the module map and the glossary; the plan gives each to the part that makes it true.</p>${itemsList(shape.living, inline)}</section>`;
}

function splitSection(split: readonly SplitPiece[] | undefined): string {
  if (split === undefined) return "";
  const rows = split
    .map(
      (piece) =>
        `<tr><td><code>${escape(piece.key)}</code></td><td>${escape(piece.title)}</td><td>${escape(piece.design)}</td><td>${piece.blockedBy.length === 0 ? `<span class="muted">nothing</span>` : piece.blockedBy.map((key) => `<code>${escape(key)}</code>`).join(" ")}</td></tr>`,
    )
    .join("");
  return `<section id="split"><h2>Split</h2><p class="legend">Publishing the design creates one sub-issue per piece; <b>none</b> starts at the plan, <b>full</b> runs a design of its own bound by these decisions.</p><table class="patterns"><thead><tr><th>Key</th><th>Title</th><th>Design</th><th>Waits for</th></tr></thead><tbody>${rows}</tbody></table></section>`;
}

function scenarioSection(shape: DesignShape): string {
  const body = shape.splitScenarios
    ? `<p class="none">Split into sub-issues: each piece holds its own.</p>`
    : shape.scenarios.length === 0
      ? `<p class="none">No acceptance scenario yet.</p>`
      : blocks(shape.scenarios, false);
  return `<section id="scenarios"><h2>Acceptance scenarios</h2>${body}</section>`;
}

function uxSection(shape: DesignShape): string {
  if (shape.userExperience === undefined) return "";
  return `<section id="ux"><h2>User experience</h2><details class="item"><summary><code>## User experience</code></summary><div class="md">${markdown(shape.userExperience)}</div></details></section>`;
}

/** The summary page of a designed Change. */
export function designPage(page: DesignPage): string {
  const { shape } = page;
  return shell({
    kind: "Design",
    change: page.change,
    issue: page.issue,
    nav: [
      ["intent", "Intent"],
      ["risks", "Risks"],
      ["criteria", "Criteria"],
      ["decisions", "Decisions"],
      ["living", "Living docs"],
      ...(page.split === undefined ? [] : [["split", "Split"] as const]),
      ...(shape.userExperience === undefined ? [] : [["ux", "User experience"] as const]),
      ["scenarios", "Scenarios"],
    ],
    top: `${topStats(page)}\n${nextLine(page)}`,
    sections: [
      firstScreen(page),
      criteriaSection(shape),
      decisionSection(shape),
      livingSection(shape),
      splitSection(page.split),
      uxSection(shape),
      scenarioSection(shape),
    ],
  });
}
