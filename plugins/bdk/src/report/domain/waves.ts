// The waves of a plan as an inline SVG for the summary page (#551, ADR-0044): one column per
// wave, one box per part in the part's colour, an arrow per `depends-on`. Drawn here rather than
// by Mermaid, so the page is complete offline without a script and the same plan gives the same
// bytes. Pure.

import { escape } from "./markdown.ts";

export interface WavePart {
  readonly id: string;
  readonly title: string;
  readonly dependsOn: readonly string[];
}

const BOX = { width: 196, height: 52 };
const GAP = { x: 64, y: 14 };
const PAD = 12;
const HEAD = 28;
const TITLE_CHARS = 22;

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

/** The two lines a part's box shows under its id: its title, cut at word ends. */
function titleLines(title: string): [string, string] {
  const words = title.split(/\s+/).filter((word) => word !== "");
  let first = "";
  let rest = 0;
  for (const word of words) {
    const next = first === "" ? word : `${first} ${word}`;
    if (next.length > TITLE_CHARS && first !== "") break;
    first = next;
    rest += 1;
  }
  return [clip(first, TITLE_CHARS), clip(words.slice(rest).join(" "), TITLE_CHARS)];
}

/**
 * The SVG of the waves; `colour(id)` names the CSS class of a part. Empty when no part has a wave.
 */
export function wavesSvg(
  waves: readonly { readonly wave: number; readonly parts: readonly string[] }[],
  parts: readonly WavePart[],
  colour: (id: string) => string,
): string {
  if (waves.length === 0) return "";
  const byId = new Map(parts.map((part) => [part.id, part]));
  const at = new Map<string, { x: number; y: number }>();
  const tallest = Math.max(...waves.map((wave) => wave.parts.length));
  const width = PAD * 2 + waves.length * BOX.width + (waves.length - 1) * GAP.x;
  const height = PAD * 2 + HEAD + tallest * BOX.height + (tallest - 1) * GAP.y;
  const out: string[] = [];
  waves.forEach((wave, column) => {
    const x = PAD + column * (BOX.width + GAP.x);
    const offset = ((tallest - wave.parts.length) * (BOX.height + GAP.y)) / 2;
    out.push(
      `<text class="wave-head" x="${String(x + BOX.width / 2)}" y="${String(PAD + 16)}" text-anchor="middle">Wave ${String(wave.wave)}</text>`,
    );
    wave.parts.forEach((id, row) => {
      at.set(id, { x, y: PAD + HEAD + offset + row * (BOX.height + GAP.y) });
    });
  });
  const edges: string[] = [];
  for (const part of parts) {
    const to = at.get(part.id);
    if (to === undefined) continue;
    for (const dep of part.dependsOn) {
      const from = at.get(dep);
      if (from === undefined) continue;
      const x1 = from.x + BOX.width;
      const y1 = from.y + BOX.height / 2;
      const x2 = to.x - 4;
      const y2 = to.y + BOX.height / 2;
      const bend = Math.max(24, (x2 - x1) / 2);
      edges.push(
        `<path class="edge" d="M${String(x1)} ${String(y1)} C${String(x1 + bend)} ${String(y1)} ${String(x2 - bend)} ${String(y2)} ${String(x2)} ${String(y2)}" marker-end="url(#arrow)"><title>${escape(`${dep} → ${part.id}`)}</title></path>`,
      );
    }
  }
  const boxes = [...at].map(([id, { x, y }]) => {
    const part = byId.get(id);
    const [first, second] = titleLines(part?.title ?? "");
    // One line sits in the middle of the box, two lines share it.
    const top = second === "" ? 31 : 21;
    return [
      `<g class="node ${colour(id)}"><title>${escape(`Part ${id}${part?.title ? `: ${part.title}` : ""}`)}</title>`,
      `<rect x="${String(x)}" y="${String(y)}" width="${String(BOX.width)}" height="${String(BOX.height)}" rx="8"/>`,
      `<text class="node-id" x="${String(x + 12)}" y="${String(y + top)}">${escape(id)}</text>`,
      `<text class="node-title" x="${String(x + 40)}" y="${String(y + top)}">${escape(first)}</text>`,
      second === ""
        ? ""
        : `<text class="node-title" x="${String(x + 40)}" y="${String(y + 39)}">${escape(second)}</text>`,
      `</g>`,
    ].join("");
  });
  return [
    `<svg class="waves" viewBox="0 0 ${String(width)} ${String(height)}" width="${String(width)}" height="${String(height)}" role="img" aria-label="Waves of the plan">`,
    `<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z"/></marker></defs>`,
    ...out,
    ...edges,
    ...boxes,
    `</svg>`,
  ].join("\n");
}
