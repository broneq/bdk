// The frame every summary page shares (ADR-0044): the counts as stat tiles, one line on what to
// run next, item lists and cards, the part colours and the style, and the page around them.
// No script and nothing loaded from elsewhere. Pure.

import { escape } from "./markdown.ts";

/** What `issue.json` says about the issue of a Change. */
export interface IssueMeta {
  readonly title?: string;
  readonly ref?: string;
  readonly url?: string;
}

/** Twelve hues that stay apart on a light and a dark background. */
const HUES = [212, 28, 140, 280, 354, 180, 48, 250, 96, 320, 0, 196];

export const colour = (index: number): string => `pc${String(index % HUES.length)}`;

export const plural = (count: number, noun: string, many = `${noun}s`): string =>
  `${String(count)} ${count === 1 ? noun : many}`;

export const isHttp = (url: string): boolean => /^https?:\/\//.test(url);

/** One count tile; `value` is HTML, the label is text. */
export function stat(label: string, value: string, tone = ""): string {
  return `<div class="stat ${tone}"><div class="stat-value">${value}</div><div class="stat-label">${escape(label)}</div></div>`;
}

export function stats(tiles: readonly string[]): string {
  return `<div class="stats">${tiles.join("")}</div>`;
}

/** The tile of a publication record: yes, linked when it is a URL, or no. */
export function publishedStat(published: string | undefined): string {
  return stat(
    "published",
    published === undefined
      ? "no"
      : isHttp(published)
        ? `<a href="${escape(published)}">yes</a>`
        : "yes",
    published === undefined ? "warn" : "good",
  );
}

/** The line under the counts: what stops the stage, or what to run next. `text` is HTML. */
export function next(tone: "good" | "bad" | "warn", text: string): string {
  return `<p class="next ${tone}">${text}</p>`;
}

/** Markdown items as a list, `None.` without one; `inline` renders each item. */
export function itemsList(items: readonly string[], inline: (text: string) => string): string {
  return items.length === 0
    ? `<p class="none">None.</p>`
    : `<ul>${items.map((item) => `<li>${inline(item)}</li>`).join("")}</ul>`;
}

/** A card of the first screen; `title` and `body` are HTML. */
export function card(title: string, body: string, bad = false): string {
  return `<div class="card${bad ? " card-bad" : ""}"><h3>${title}</h3>${body}</div>`;
}

/** The section of the first-screen cards, or nothing without a card. */
export function cards(id: string, title: string, list: readonly string[]): string {
  return list.length === 0
    ? ""
    : `<section id="${id}"><h2>${escape(title)}</h2><div class="cards">${list.join("")}</div></section>`;
}

/** The checklist of the run, `checklist.md`, collapsed under its counts per status. */
export function checklistSection(
  checklist: string | undefined,
  markdown: (text: string) => string,
): string {
  if (checklist === undefined) return "";
  const statuses = [...checklist.matchAll(/\|\s*(open|ok|violation|n\/a)\s*\|/g)].map(
    (match) => match[1] ?? "",
  );
  const count = (status: string): number => statuses.filter((each) => each === status).length;
  const facts = `${plural(statuses.length, "item")}: ${String(count("open"))} open, ${String(count("ok"))} ok, ${String(count("violation"))} violation, ${String(count("n/a"))} n/a`;
  return `<section id="checklist"><h2>Checklist</h2><details><summary><code>checklist.md</code> <span class="muted">${escape(facts)}</span></summary><div class="md">${markdown(checklist)}</div></details></section>`;
}

export interface Shell {
  /** `Plan`, `Design`, `Review`. */
  readonly kind: string;
  readonly change: string;
  readonly issue: IssueMeta;
  /** Section id and label, in page order. */
  readonly nav: readonly (readonly [string, string])[];
  /** The stat tiles and the next line, HTML. */
  readonly top: string;
  /** The sections, HTML; empty ones are dropped. */
  readonly sections: readonly string[];
}

/** The whole page around its sections. */
export function shell(page: Shell): string {
  const title = page.issue.title ?? page.change;
  const ref =
    page.issue.ref === undefined
      ? ""
      : page.issue.url !== undefined && isHttp(page.issue.url)
        ? ` · <a href="${escape(page.issue.url)}">${escape(page.issue.ref)}</a>`
        : ` · ${escape(page.issue.ref)}`;
  const nav = page.nav.map(([id, label]) => `<a href="#${id}">${label}</a>`).join("");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(page.kind)}: ${escape(title)}</title>
<style>${style()}</style>
</head>
<body>
<main>
<header>
<h1>${escape(page.kind)}: ${escape(title)}</h1>
<p>Change <code>${escape(page.change)}</code>${ref}</p>
<nav>${nav}</nav>
</header>
${page.top}
${page.sections.filter((html) => html !== "").join("\n")}
</main>
</body>
</html>
`;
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
.level{display:inline-block;font:600 11px/16px ui-sans-serif,system-ui,sans-serif;padding:0 6px;border-radius:4px;border:1px solid currentColor;white-space:nowrap}
.lv-blocker{color:var(--bad)}.lv-should-fix{color:var(--warn)}.lv-nice-to-have,.lv-not-a-problem,.lv-unleveled{color:var(--muted)}
.dc-fix{color:var(--warn)}.dc-accept,.dc-defer{color:var(--muted)}.dc-undecided{color:var(--bad)}
.findings{width:100%}
.rounds th{white-space:nowrap}
.rounds td{text-align:center;font-variant-numeric:tabular-nums}
.rounds td.decisions{text-align:left}
.findings td:nth-child(-n+3){white-space:nowrap}
details.item{background:var(--card);border:1px solid var(--line);border-radius:8px;margin:8px 0;padding:8px 12px}
details.item>summary{cursor:pointer}
details.item[open]>summary{margin-bottom:8px}
.ac{list-style:none;padding-left:0}
.ac li{margin:4px 0}
blockquote{margin:0 0 8px;padding:2px 12px;border-left:3px solid var(--line);color:var(--muted)}
${parts}`;
}
