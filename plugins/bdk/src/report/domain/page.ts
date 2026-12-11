// The plan summary page of a Change (#551, ADR-0044): one self-contained HTML file, no script and
// nothing loaded from elsewhere, the same bytes for the same run files. Top down, so its first
// screen is enough to decide whether to execute: the counts and the verdict, the TL;DR, the risks
// and choices; then the file tree, the patterns, the waves, the coverage heatmap, and last the
// part cards and the checklist, collapsed. Pure.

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
  readonly issue: { readonly title?: string; readonly ref?: string; readonly url?: string };
  readonly shape: PlanShape;
  readonly files: readonly PlannedFile[];
  readonly overview: string | undefined;
  readonly checklist: string | undefined;
  /** The last plan verification report; undefined before the first. */
  readonly verify: VerifyReport | undefined;
  /** The URL of the `BDK plan` comment, when the plan is published. */
  readonly published: string | undefined;
}

/** Twelve hues that stay apart on a light and a dark background. */
const HUES = [212, 28, 140, 280, 354, 180, 48, 250, 96, 320, 0, 196];

const colour = (index: number): string => `pc${String(index % HUES.length)}`;

const plural = (count: number, noun: string, many = `${noun}s`): string =>
  `${String(count)} ${count === 1 ? noun : many}`;

function partClasses(shape: PlanShape): Map<string, string> {
  return new Map(shape.parts.map((part, index) => [part.id, colour(index)]));
}

function chip(id: string, classes: ReadonlyMap<string, string>): string {
  return `<a class="chip ${classes.get(id) ?? ""}" href="#part-${escape(id)}">${escape(id)}</a>`;
}

function stat(label: string, value: string, tone = ""): string {
  return `<div class="stat ${tone}"><div class="stat-value">${value}</div><div class="stat-label">${escape(label)}</div></div>`;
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
  out.push(
    stat(
      "published",
      page.published === undefined
        ? "no"
        : /^https?:\/\//.test(page.published)
          ? `<a href="${escape(page.published)}">yes</a>`
          : "yes",
      page.published === undefined ? "warn" : "good",
    ),
  );
  return `<div class="stats">${out.join("")}</div>`;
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
    return `<p class="next bad">Not ready: ${stops.join("; ")}. <code>/bdk:plan ${change}</code> continues the plan.</p>`;
  }
  if (page.published === undefined) {
    return `<p class="next warn">Verified, not published: <code>/bdk:plan ${change}</code> publishes it.</p>`;
  }
  return `<p class="next good">Ready: <code>/bdk:execute ${change}</code> approves the plan and builds it.</p>`;
}

function itemsList(items: readonly string[]): string {
  return items.length === 0
    ? `<p class="none">None.</p>`
    : `<ul>${items.map((item) => `<li>${inline(item)}</li>`).join("")}</ul>`;
}

function firstScreen(page: PlanPage): string {
  const overview = page.overview ?? "";
  const tldr = sectionItems(overview, "TL;DR");
  const others = sections(overview).filter((section) => section.title !== "TL;DR");
  const cards = others.map(
    (section) =>
      `<div class="card"><h3>${inline(section.title)}</h3>${itemsList(sectionItems(overview, section.title))}</div>`,
  );
  if (page.verify !== undefined) {
    cards.push(
      `<div class="card${page.verify.mustAddress.length > 0 ? " card-bad" : ""}"><h3>Blocking remarks</h3>${itemsList(page.verify.mustAddress)}</div>`,
      `<div class="card"><h3>Non-blocking remarks</h3>${itemsList(page.verify.shouldConsider)}</div>`,
    );
  }
  return [
    `<section id="tldr"><h2>TL;DR</h2>`,
    page.overview === undefined
      ? `<p class="none">No <code>plan/overview.md</code>: run <code>/bdk:plan ${escape(page.change)}</code> to write it.</p>`
      : itemsList(tldr),
    `</section>`,
    cards.length === 0
      ? ""
      : `<section id="risks"><h2>Risks and choices</h2><div class="cards">${cards.join("")}</div></section>`,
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

function checklistSection(page: PlanPage): string {
  if (page.checklist === undefined) return "";
  const statuses = [...page.checklist.matchAll(/\|\s*(open|ok|violation|n\/a)\s*\|/g)].map(
    (match) => match[1] ?? "",
  );
  const count = (status: string): number => statuses.filter((each) => each === status).length;
  const facts = `${plural(statuses.length, "item")}: ${String(count("open"))} open, ${String(count("ok"))} ok, ${String(count("violation"))} violation, ${String(count("n/a"))} n/a`;
  return `<section id="checklist"><h2>Checklist</h2><details><summary><code>checklist.md</code> <span class="muted">${escape(facts)}</span></summary><div class="md">${markdown(page.checklist)}</div></details></section>`;
}

function style(): string {
  const parts = HUES.map((hue, index) => `.${colour(index)}{--hue:${String(hue)}}`).join("");
  return `
:root{color-scheme:light dark;--bg:#fbfbfa;--fg:#1d1d1f;--muted:#6b6b70;--line:#e3e3e0;--card:#fff;--good:#1a7f37;--bad:#c62828;--warn:#9a6700;--l:46%;--s:62%;--tint:93%;--on:#fff}
@media (prefers-color-scheme:dark){:root{--bg:#141416;--fg:#ececef;--muted:#9a9aa2;--line:#2c2c31;--card:#1c1c20;--good:#4ac26b;--bad:#ff6b6b;--warn:#e3b341;--l:66%;--s:60%;--tint:24%;--on:#111}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.55 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:1180px;margin:0 auto;padding:28px 24px 80px}
header h1{font-size:26px;margin:0 0 4px}
header p{margin:0;color:var(--muted)}
nav{display:flex;flex-wrap:wrap;gap:6px 14px;margin:14px 0 0;font-size:13px}
nav a{color:var(--muted)}
h2{font-size:19px;margin:36px 0 12px;padding-bottom:6px;border-bottom:1px solid var(--line)}
h3{font-size:15px;margin:0 0 6px}
a{color:inherit}
code{font:13px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;background:color-mix(in srgb,var(--fg) 7%,transparent);padding:1px 5px;border-radius:4px}
pre{overflow:auto;background:color-mix(in srgb,var(--fg) 6%,transparent);padding:10px 12px;border-radius:6px}
pre code{background:none;padding:0}
.muted,.legend{color:var(--muted)}
.legend{font-size:13px;margin:0 0 12px}
.none{color:var(--muted);font-style:italic}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin:22px 0 0}
.stat{background:var(--card);border:1px solid var(--line);border-left:4px solid var(--line);border-radius:8px;padding:10px 12px}
.stat.good{border-left-color:var(--good)}.stat.bad{border-left-color:var(--bad)}.stat.warn{border-left-color:var(--warn)}
.next{margin:14px 0 0;padding:10px 14px;border-radius:8px;border:1px solid var(--line);background:var(--card);font-weight:550}
.next.good{border-color:var(--good)}.next.bad{border-color:var(--bad)}.next.warn{border-color:var(--warn)}
.stat-value{font-size:20px;font-weight:650;line-height:1.2}
.stat-label{font-size:12px;color:var(--muted);overflow-wrap:anywhere}
#tldr ul{font-size:16px}
.cards{display:grid;align-items:start;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px}
.card{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:12px 14px}
.card ul{margin:0;padding-left:18px}.card p{margin:0}
.card-bad{border-color:var(--bad)}
.bad-text{color:var(--bad)}
.chip{display:inline-block;min-width:26px;text-align:center;font:600 12px/18px ui-monospace,Menlo,monospace;padding:0 6px;margin:0 2px;border-radius:9px;text-decoration:none;color:var(--on);background:hsl(var(--hue) var(--s) var(--l))}
.badge{display:inline-block;font:600 11px/16px ui-sans-serif,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.03em;padding:0 6px;border-radius:4px;border:1px solid currentColor}
.st-new{color:var(--good)}.st-changed{color:var(--warn)}.st-deleted{color:var(--bad)}
.tree{list-style:none;margin:0;padding-left:18px}
#files>.tree{padding-left:0}
.tree li{margin:2px 0}
.file code{color:var(--fg)}
.file.st-deleted code{text-decoration:line-through}
.dir summary{cursor:pointer}
.dir-name{font:600 13px ui-monospace,Menlo,monospace}
table{border-collapse:collapse;font-size:14px}
th,td{border:1px solid var(--line);padding:5px 8px;text-align:left;vertical-align:top}
thead th{background:color-mix(in srgb,var(--fg) 4%,transparent)}
.patterns{width:100%}
.patterns td:first-child{white-space:nowrap}
.scroll{overflow:auto}
.heatmap td{width:40px;text-align:center;font:600 12px ui-monospace,Menlo,monospace}
.heatmap th[scope=row]{font-weight:500;max-width:420px}
.heatmap td.own{color:var(--on);background:hsl(var(--hue) var(--s) var(--l))}
.heatmap td.mention{background:color-mix(in srgb,var(--fg) 12%,transparent)}
.heatmap tr.uncovered th,.heatmap tr.twice th{color:var(--bad)}
svg.waves{max-width:100%;height:auto}
.wave-head{font:600 13px ui-sans-serif,system-ui,sans-serif;fill:var(--muted)}
.node rect{fill:hsl(var(--hue) var(--s) var(--tint));stroke:hsl(var(--hue) var(--s) var(--l));stroke-width:1.5}
.node-id{font:700 14px ui-monospace,Menlo,monospace;fill:hsl(var(--hue) var(--s) var(--l))}
.node-title{font:12.5px ui-sans-serif,system-ui,sans-serif;fill:var(--fg)}
.edge{fill:none;stroke:var(--muted);stroke-width:1.4}
marker path{fill:var(--muted)}
details.part{background:var(--card);border:1px solid var(--line);border-radius:8px;margin:8px 0;padding:8px 12px}
details.part>summary{cursor:pointer}
details.part[open]>summary{margin-bottom:8px}
.md h3{font-size:16px}.md h4{font-size:14px;margin:14px 0 4px}
.md table{margin:6px 0}
#checklist summary{cursor:pointer}
${parts}`;
}

/** The summary page of a planned Change. */
export function planPage(page: PlanPage): string {
  const classes = partClasses(page.shape);
  const covered = coverage(page.shape);
  const title = page.issue.title ?? page.change;
  const ref =
    page.issue.ref === undefined
      ? ""
      : page.issue.url !== undefined && /^https?:\/\//.test(page.issue.url)
        ? ` · <a href="${escape(page.issue.url)}">${escape(page.issue.ref)}</a>`
        : ` · ${escape(page.issue.ref)}`;
  const sectionsHtml = [
    firstScreen(page),
    fileSection(page, classes),
    patternSection(page, classes),
    waveSection(page, classes),
    coverageSection(covered, page, classes),
    partCards(page, classes),
    checklistSection(page),
  ];
  const nav = [
    ["tldr", "TL;DR"],
    ...(page.overview === undefined && page.verify === undefined ? [] : [["risks", "Risks"]]),
    ["files", "Files"],
    ["patterns", "Patterns"],
    ["waves", "Waves"],
    ["coverage", "Coverage"],
    ["parts", "Parts"],
    ...(page.checklist === undefined ? [] : [["checklist", "Checklist"]]),
  ]
    .map(([id, label]) => `<a href="#${id ?? ""}">${label ?? ""}</a>`)
    .join("");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Plan: ${escape(title)}</title>
<style>${style()}</style>
</head>
<body>
<main>
<header>
<h1>Plan: ${escape(title)}</h1>
<p>Change <code>${escape(page.change)}</code>${ref}</p>
<nav>${nav}</nav>
</header>
${stats(page, covered)}
${next(page, covered)}
${sectionsHtml.filter((html) => html !== "").join("\n")}
</main>
</body>
</html>
`;
}
