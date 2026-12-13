// The plan summary page of a Change (#551, ADR-0044): one self-contained HTML file, no script and
// nothing loaded from elsewhere, the same bytes for the same run files. Top down, so its first
// screen is enough to decide whether to execute: the counts and the verdict, the TL;DR, the risks
// and choices; then the file tree, the patterns, the waves, the coverage heatmap, and last the
// part cards and the checklist, collapsed. Pure.

import {
  card,
  cards,
  checklistSection,
  colour,
  itemsList,
  next as nextLine,
  plural,
  publishedStat,
  shell,
  stat,
  stats as tiles,
} from "./layout.ts";
import type { IssueMeta } from "./layout.ts";
import { escape, inline, markdown } from "./markdown.ts";
import { coverage, fileTree, patternRows, sectionItems, sections } from "./summary.ts";
import type { Coverage, PlannedFile, PlanShape, TreeDir } from "./summary.ts";
import { wavesSvg } from "./waves.ts";

export interface VerifyReport {
  /** Run-directory-relative, `plan/verify-2.md`. */
  readonly path: string;
  readonly verdict: string | undefined;
  readonly mustAddress: readonly string[];
  readonly shouldConsider: readonly string[];
}

export interface PlanPage {
  readonly change: string;
  readonly issue: IssueMeta;
  readonly shape: PlanShape;
  readonly files: readonly PlannedFile[];
  readonly overview: string | undefined;
  readonly checklist: string | undefined;
  /** The last plan verification report; undefined before the first. */
  readonly verify: VerifyReport | undefined;
  /** The URL of the `BDK plan` comment, when the plan is published. */
  readonly published: string | undefined;
}

function partClasses(shape: PlanShape): Map<string, string> {
  return new Map(shape.parts.map((part, index) => [part.id, colour(index)]));
}

function chip(id: string, classes: ReadonlyMap<string, string>): string {
  return `<a class="chip ${classes.get(id) ?? ""}" href="#part-${escape(id)}">${escape(id)}</a>`;
}

function stats(page: PlanPage, covered: Coverage | null): string {
  const { shape, files, verify } = page;
  const count = (state: PlannedFile["state"]): number =>
    files.filter((file) => file.state === state).length;
  const unplaced = shape.parts.filter((part) => part.wave === null).length;
  const out = [
    stat("parts", String(shape.parts.length)),
    stat("waves", String(shape.waves.length), unplaced > 0 ? "bad" : ""),
    stat(
      "files",
      `<span class="st-new">+${String(count("new"))}</span> <span class="st-changed">~${String(count("changed"))}</span> <span class="st-deleted">−${String(count("deleted"))}</span>`,
    ),
  ];
  if (covered !== null) {
    const total = covered.rows.length;
    out.push(
      stat(
        covered.kind === "scenario" ? "scenarios owned" : "criteria owned",
        `${String(covered.owned)}/${String(total)}`,
        covered.owned === total && total > 0 ? "good" : "bad",
      ),
    );
  }
  if (verify === undefined) out.push(stat("verification", "none yet", "warn"));
  else {
    const tone = verify.verdict === "pass" ? "good" : verify.verdict === "fail" ? "bad" : "warn";
    out.push(stat(`verification, ${verify.path}`, escape(verify.verdict ?? "unknown"), tone));
    out.push(
      stat(
        "blocking remarks",
        String(verify.mustAddress.length),
        verify.mustAddress.length > 0 ? "bad" : "good",
      ),
      stat("non-blocking remarks", String(verify.shouldConsider.length)),
    );
  }
  out.push(publishedStat(page.published));
  return tiles(out);
}

/** One line under the counts: whether the plan is ready to execute, and else what stops it. */
function next(page: PlanPage, covered: Coverage | null): string {
  const change = escape(page.change);
  const stops: string[] = [];
  const unplaced = page.shape.parts.filter((part) => part.wave === null).length;
  if (unplaced > 0) stops.push(`${plural(unplaced, "part")} without a wave`);
  if (covered !== null && covered.owned < covered.rows.length) {
    const gaps = covered.rows.length - covered.owned;
    stops.push(
      `${plural(gaps, covered.kind === "scenario" ? "scenario" : "criterion", covered.kind === "scenario" ? "scenarios" : "criteria")} not owned by exactly one part`,
    );
  }
  if (page.verify === undefined) stops.push("not verified yet");
  else if (page.verify.verdict !== "pass")
    stops.push(`the last verification says ${escape(page.verify.verdict ?? "nothing")}`);
  if (stops.length > 0) {
    return nextLine(
      "bad",
      `Not ready: ${stops.join("; ")}. <code>/bdk:plan ${change}</code> continues the plan.`,
    );
  }
  if (page.published === undefined) {
    return nextLine(
      "warn",
      `Verified, not published: <code>/bdk:plan ${change}</code> publishes it.`,
    );
  }
  return nextLine(
    "good",
    `Ready: <code>/bdk:execute ${change}</code> approves the plan and builds it.`,
  );
}

function firstScreen(page: PlanPage): string {
  const overview = page.overview ?? "";
  const tldr = sectionItems(overview, "TL;DR");
  const others = sections(overview).filter((section) => section.title !== "TL;DR");
  const list = others.map((section) =>
    card(inline(section.title), itemsList(sectionItems(overview, section.title), inline)),
  );
  if (page.verify !== undefined) {
    list.push(
      card(
        "Blocking remarks",
        itemsList(page.verify.mustAddress, inline),
        page.verify.mustAddress.length > 0,
      ),
      card("Non-blocking remarks", itemsList(page.verify.shouldConsider, inline)),
    );
  }
  return [
    `<section id="tldr"><h2>TL;DR</h2>`,
    page.overview === undefined
      ? `<p class="none">No <code>plan/overview.md</code>: run <code>/bdk:plan ${escape(page.change)}</code> to write it.</p>`
      : itemsList(tldr, inline),
    `</section>`,
    cards("risks", "Risks and choices", list),
  ].join("\n");
}

function tree(dir: TreeDir, classes: ReadonlyMap<string, string>): string {
  const dirs = dir.dirs.map((sub) => {
    const count = countFiles(sub);
    return `<li class="dir"><details open><summary><span class="dir-name">${escape(sub.name)}/</span> <span class="muted">${plural(count, "file")}</span></summary>${tree(sub, classes)}</details></li>`;
  });
  const files = dir.files.map(
    (file) =>
      `<li class="file st-${file.state}"><span class="badge">${file.state}</span> <code>${escape(file.name)}</code> ${file.parts.map((id) => chip(id, classes)).join("")}</li>`,
  );
  return `<ul class="tree">${[...dirs, ...files].join("")}</ul>`;
}

function countFiles(dir: TreeDir): number {
  return dir.files.length + dir.dirs.reduce((sum, sub) => sum + countFiles(sub), 0);
}

function fileSection(page: PlanPage, classes: ReadonlyMap<string, string>): string {
  return `<section id="files"><h2>Files</h2><p class="legend"><span class="badge st-new">new</span> not in the project yet · <span class="badge st-changed">changed</span> exists today · <span class="badge st-deleted">deleted</span> a task deletes it · the chips name the parts</p>${tree(fileTree(page.files), classes)}</section>`;
}

function patternSection(page: PlanPage, classes: ReadonlyMap<string, string>): string {
  const rows = patternRows(page.shape);
  const body =
    rows.length === 0
      ? `<p class="none">No part names a pattern.</p>`
      : `<table class="patterns"><thead><tr><th>Reference</th><th>Pattern</th><th>Parts</th></tr></thead><tbody>${rows
          .map(
            (row) =>
              `<tr class="pt-${row.kind}"><td>${row.kind === "code" ? `<code>${escape(row.reference)}</code>` : row.kind === "invalid" ? `<span class="badge st-deleted">unreadable</span>` : escape(row.reference)}</td><td>${inline(row.sentence)}</td><td>${row.parts.map((id) => chip(id, classes)).join("")}</td></tr>`,
          )
          .join("")}</tbody></table>`;
  return `<section id="patterns"><h2>Patterns</h2>${body}</section>`;
}

function waveSection(page: PlanPage, classes: ReadonlyMap<string, string>): string {
  const { shape } = page;
  const svg = wavesSvg(shape.waves, shape.parts, (id) => classes.get(id) ?? "");
  const unplaced = shape.parts.filter((part) => part.wave === null).map((part) => part.id);
  return [
    `<section id="waves"><h2>Waves</h2>`,
    `<p class="legend">The parts of a wave are built at the same time; an arrow is a <code>depends-on</code>.</p>`,
    svg === "" ? `<p class="none">No part has a wave.</p>` : `<div class="scroll">${svg}</div>`,
    unplaced.length === 0
      ? ""
      : `<p class="bad-text">No wave: ${unplaced.map((id) => chip(id, classes)).join("")} (a frontmatter fault, an unknown dependency or a cycle; run <code>bdk plan check</code>).</p>`,
    `</section>`,
  ].join("\n");
}

function coverageSection(
  covered: Coverage | null,
  page: PlanPage,
  classes: ReadonlyMap<string, string>,
): string {
  const what = covered?.kind === "ac" ? "acceptance criteria" : "scenarios";
  if (covered === null || covered.rows.length === 0) {
    return `<section id="coverage"><h2>Coverage</h2><p class="none">The issue names no ${what}.</p></section>`;
  }
  const ids = page.shape.parts.map((part) => part.id);
  const head = `<tr><th>${covered.kind === "ac" ? "Criterion" : "Scenario"}</th>${ids.map((id) => `<th>${chip(id, classes)}</th>`).join("")}</tr>`;
  const rows = covered.rows.map((row) => {
    const problem = row.owners.length === 0 ? "uncovered" : row.owners.length > 1 ? "twice" : "";
    const cells = ids.map((id) => {
      const owner = row.owners.includes(id);
      const mentions = row.mentions[id] ?? 0;
      if (!owner && mentions === 0) return `<td></td>`;
      const title = `${owner ? `owned by part ${id}` : `named by part ${id}`}, ${plural(mentions, "Verified by line")}`;
      return `<td class="${owner ? `own ${classes.get(id) ?? ""}` : "mention"}" title="${escape(title)}">${owner && mentions === 0 ? "!" : String(mentions)}</td>`;
    });
    return `<tr class="${problem}"><th scope="row">${escape(row.name)}${problem === "" ? "" : ` <span class="badge st-deleted">${problem}</span>`}</th>${cells.join("")}</tr>`;
  });
  return [
    `<section id="coverage"><h2>Coverage</h2>`,
    `<p class="legend">One row per ${covered.kind === "ac" ? "acceptance criterion" : "scenario"} of the issue. A coloured cell is the part that owns it; the number counts that part's <code>Verified by:</code> lines naming it (<b>!</b> when none does). A grey cell is another part that names it.</p>`,
    `<div class="scroll"><table class="heatmap"><thead>${head}</thead><tbody>${rows.join("")}</tbody></table></div>`,
    `</section>`,
  ].join("\n");
}

function partCards(page: PlanPage, classes: ReadonlyMap<string, string>): string {
  const cards = page.shape.parts.map((part) => {
    const facts = [
      part.wave === null ? "no wave" : `wave ${String(part.wave)}`,
      plural(part.tasks, "task"),
      plural(part.files.length, "file"),
      part.dependsOn.length === 0
        ? "depends on nothing"
        : `depends on ${part.dependsOn.join(", ")}`,
    ].join(" · ");
    return `<details class="part" id="part-${escape(part.id)}"><summary>${chip(part.id, classes)} <b>${escape(part.title === "" ? `Part ${part.id}` : part.title)}</b> <span class="muted">${escape(facts)}</span></summary><div class="md">${markdown(part.text)}</div></details>`;
  });
  return `<section id="parts"><h2>Parts</h2>${cards.join("\n")}</section>`;
}

/** The summary page of a planned Change. */
export function planPage(page: PlanPage): string {
  const classes = partClasses(page.shape);
  const covered = coverage(page.shape);
  return shell({
    kind: "Plan",
    change: page.change,
    issue: page.issue,
    nav: [
      ["tldr", "TL;DR"],
      ...(page.overview === undefined && page.verify === undefined
        ? []
        : [["risks", "Risks"] as const]),
      ["files", "Files"],
      ["patterns", "Patterns"],
      ["waves", "Waves"],
      ["coverage", "Coverage"],
      ["parts", "Parts"],
      ...(page.checklist === undefined ? [] : [["checklist", "Checklist"] as const]),
    ],
    top: `${stats(page, covered)}\n${next(page, covered)}`,
    sections: [
      firstScreen(page),
      fileSection(page, classes),
      patternSection(page, classes),
      waveSection(page, classes),
      coverageSection(covered, page, classes),
      partCards(page, classes),
      checklistSection(page.checklist, markdown),
    ],
  });
}
