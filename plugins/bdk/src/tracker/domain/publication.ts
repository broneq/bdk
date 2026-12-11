// The documents a Change publishes on its issue (ADR-0041, ADR-0045,
// `docs/bdk/concepts/tracker-specs.md`): `BDK design`, the spec `issue.md` as written, `BDK plan`,
// the plan files each in a fence, and `BDK review`, the result of the review stage. Each is a
// comment, or an issue artifact when `tracker.publish` is `artifacts`. A marker on the first line
// finds each one, so it is edited in place and never posted twice; the text of the design and the
// plan below it is the run files again, so a run rebuilds from it. Pure: formatting and parsing.

/** The stages whose publication a run records and rebuilds from (`design/published.md`). */
export const PUBLICATIONS = ["design", "plan"] as const;
export type Publication = (typeof PUBLICATIONS)[number];

/** Every document BDK publishes: the review is published, never rebuilt from. */
export const DOCUMENTS = ["design", "plan", "review"] as const;
export type Document = (typeof DOCUMENTS)[number];

/** GitHub refuses a comment body longer than this many characters. */
export const COMMENT_LIMIT = 65536;

/** A plan file a `BDK plan` comment may hold: never a path outside these. */
const PLAN_FILE = /^(plan\/overview\.md|checklist\.md|plan\/parts\/\d{2}\.md)$/;

const MARKER = /^<!-- bdk:(design|plan|review)((?: [a-z_]+=[^\s>]+)*) -->$/;
const FILE_MARKER = /^<!-- bdk:file (\S+) -->$/;

const TITLES: Readonly<Record<Document, string>> = {
  design: "**BDK design**: the acceptance criteria, scenarios and key decisions BDK works from.",
  plan: "**BDK plan**: the plan parts BDK builds, one file each.",
  review: "**BDK review**: the result of the review stage, its rounds and what it left open.",
};
const NOTE =
  "BDK edits this in place each time the stage ends. An edit made here wins over the local run files at the next fetch.";
const REVIEW_NOTE = "BDK edits this in place each time the Change closes.";

/** One run file of a publication, by its run-directory-relative path. */
export interface PublishedFile {
  readonly path: string;
  readonly text: string;
}

export interface DesignComment {
  readonly kind: "design";
  /** The last scope-log entry published with the design (`SL-<n>`), or `none`. */
  readonly scopeLog: string;
  /** The text of `issue.md`. */
  readonly spec: string;
}

export interface PlanComment {
  readonly kind: "plan";
  /** The hash of the `issue.md` the plan was published against. */
  readonly issue: string;
  /** `plan/overview.md`, `checklist.md` and the parts `plan/parts/NN.md`, in that order. */
  readonly files: readonly PublishedFile[];
}

export type Parsed = DesignComment | PlanComment;

/** A text as a publication holds it: LF line ends and exactly one final newline. */
export function canonical(text: string): string {
  return `${text.replace(/\r\n?/g, "\n").replace(/\s+$/, "")}\n`;
}

function attributes(text: string): Map<string, string> {
  return new Map(
    text
      .trim()
      .split(/\s+/)
      .filter((pair) => pair !== "")
      .map((pair) => {
        const at = pair.indexOf("=");
        return [pair.slice(0, at), pair.slice(at + 1)];
      }),
  );
}

/** A fence longer than every backtick run that opens a line of `text`. */
function fenceFor(text: string): string {
  const longest = Math.max(
    2,
    ...text.split("\n").map((line) => /^\s*(`+)/.exec(line)?.[1]?.length ?? 0),
  );
  return "`".repeat(longest + 1);
}

/** Why a plan file cannot be published, or null. */
export function planFileProblem(file: PublishedFile): string | null {
  if (!PLAN_FILE.test(file.path)) return `${file.path} is not a plan file`;
  if (file.text.split(/\r?\n/).some((line) => FILE_MARKER.test(line) || MARKER.test(line)))
    return `${file.path} holds a line that is a BDK comment marker`;
  return null;
}

export function formatDesign(spec: string, scopeLog: string): string {
  return `<!-- bdk:design scope_log=${scopeLog} -->\n${TITLES.design}\n${NOTE}\n\n---\n\n${canonical(spec)}`;
}

/** The `BDK review`: `review/result.md` as written. */
export function formatReview(result: string): string {
  return `<!-- bdk:review -->\n${TITLES.review}\n${REVIEW_NOTE}\n\n---\n\n${canonical(result)}`;
}

/** One part of the waves diagram: its id, title and the parts it depends on. */
export interface DiagramPart {
  readonly id: string;
  readonly title: string;
  readonly dependsOn: readonly string[];
}

/** A Mermaid label: quotes as entities, one line, at most 40 characters. */
function label(text: string): string {
  const line = text.replace(/\s+/g, " ").trim();
  const short = line.length > 40 ? `${line.slice(0, 39).trimEnd()}…` : line;
  return short.replaceAll('"', "#quot;");
}

/**
 * The waves of a plan as a Mermaid flowchart (#551): one box per wave, its parts inside, an edge
 * per `depends-on`. GitHub draws it; a run rebuilt from the comment ignores it, since the parts
 * hold the same facts. Empty when no part has a wave.
 */
export function wavesDiagram(
  waves: readonly { readonly wave: number; readonly parts: readonly string[] }[],
  parts: readonly DiagramPart[],
): string {
  if (waves.length === 0) return "";
  const byId = new Map(parts.map((part) => [part.id, part]));
  const placed = new Set(waves.flatMap((wave) => wave.parts));
  const lines = ["```mermaid", "flowchart TB"];
  for (const wave of waves) {
    lines.push(`  subgraph w${String(wave.wave)}["Wave ${String(wave.wave)}"]`);
    for (const id of wave.parts) {
      const title = byId.get(id)?.title ?? "";
      lines.push(`    p${id}["${label(title === "" ? id : `${id} ${title}`)}"]`);
    }
    lines.push("  end");
  }
  for (const part of parts) {
    if (!placed.has(part.id)) continue;
    for (const dep of part.dependsOn) if (placed.has(dep)) lines.push(`  p${dep} --> p${part.id}`);
  }
  lines.push("```");
  return `${lines.join("\n")}\n`;
}

/** The `BDK plan` comment: the waves diagram, when given, then each plan file in a fence. */
export function formatPlan(
  issueHash: string,
  files: readonly PublishedFile[],
  diagram = "",
): string {
  const waves = diagram === "" ? "" : `**Waves**\n\n${diagram}\n`;
  const blocks = files.map((file) => {
    const text = canonical(file.text);
    const fence = fenceFor(text);
    return `<!-- bdk:file ${file.path} -->\n<details><summary><code>${file.path}</code></summary>\n\n${fence}markdown\n${text}${fence}\n\n</details>\n`;
  });
  return `<!-- bdk:plan issue=${issueHash} -->\n${TITLES.plan}\n${NOTE}\n\n${waves}${blocks.join("\n")}`;
}

/** The document a comment or artifact holds, from its first line; undefined for another one. */
export function kindOf(body: string): Document | undefined {
  const first = body.replace(/\r\n?/g, "\n").split("\n", 1)[0] ?? "";
  const kind = MARKER.exec(first)?.[1];
  return kind === "design" || kind === "plan" || kind === "review" ? kind : undefined;
}

/**
 * The first comment or artifact holding `kind`, oldest first: the one BDK edits; a later copy is
 * ignored.
 */
export function findPublication<T extends { readonly body: string }>(
  items: readonly T[],
  kind: Document,
): T | undefined {
  return items.find((item) => kindOf(item.body) === kind);
}

function parsePlanFiles(lines: readonly string[]): PublishedFile[] | string {
  const files: PublishedFile[] = [];
  let i = 0;
  while (i < lines.length) {
    const path = FILE_MARKER.exec(lines[i] ?? "")?.[1];
    i += 1;
    if (path === undefined) continue;
    while (i < lines.length && !/^(`{3,})markdown\s*$/.test(lines[i] ?? "")) i += 1;
    const fence = /^(`{3,})/.exec(lines[i] ?? "")?.[1];
    if (fence === undefined) return `${path} has no fenced block`;
    const start = i + 1;
    let end = start;
    while (end < lines.length && lines[end] !== fence) end += 1;
    if (end >= lines.length) return `${path} has no closing fence`;
    const file = { path, text: canonical(lines.slice(start, end).join("\n")) };
    const problem = planFileProblem(file);
    if (problem !== null) return problem;
    if (files.some((each) => each.path === path)) return `${path} twice`;
    files.push(file);
    i = end + 1;
  }
  return files.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}

/**
 * The run files a publication comment holds, or why it cannot be read back: a comment edited on
 * the tracker into a form BDK cannot rebuild from is named, never half applied.
 */
export function parsePublication(body: string): Parsed | string {
  const lines = body.replace(/\r\n?/g, "\n").split("\n");
  const marker = MARKER.exec(lines[0] ?? "");
  if (marker === null) return "no BDK marker on its first line";
  if (marker[1] === "review") return "a review, which no run is rebuilt from";
  const attrs = attributes(marker[2] ?? "");
  if (marker[1] === "design") {
    const rule = lines.indexOf("---");
    if (rule === -1) return "no --- line between the note and the spec";
    return {
      kind: "design",
      scopeLog: attrs.get("scope_log") ?? "none",
      spec: canonical(lines.slice(rule + 2).join("\n")),
    };
  }
  const issue = attrs.get("issue");
  if (issue === undefined || !/^[0-9a-f]{16}$/.test(issue)) return "no issue hash in its marker";
  const files = parsePlanFiles(lines.slice(1));
  if (typeof files === "string") return files;
  if (!files.some((file) => file.path.startsWith("plan/parts/"))) return "no plan part";
  return { kind: "plan", issue, files };
}
