// The rule file of the BDK pack (ADR-0037): YAML frontmatter and
// the rule text. The id is the file name and the language pack the `languages/<name>/` directory,
// so neither can disagree with the file's place.

import { z } from "zod";

import { readFrontmatter, splitFrontmatter } from "../../shared/frontmatter/index.ts";

export const STAGES = ["design", "plan", "execute", "review"] as const;
export type Stage = (typeof STAGES)[number];

export const KINDS = ["house", "knowledge"] as const;
/** `bdk` for a pack rule, else the configuration layer that sets a project rule's text. */
export const ORIGINS = ["bdk", "global", "project", "local"] as const;
export type Origin = (typeof ORIGINS)[number];

/** The prefix of the BDK pack's ids; a `rules` entry with it adjusts a pack rule. */
export const PACK_PREFIX = "BDK-";

const ID = /^[A-Za-z0-9][A-Za-z0-9-]*$/;
const text = z.string().min(1, "must not be empty");

const Frontmatter = z
  .strictObject({
    kind: z.enum(KINDS),
    paths: z.array(text).min(1, "must name at least one glob"),
    stages: z
      .array(z.enum(STAGES))
      .min(1, "must name at least one stage")
      .refine((stages) => new Set(stages).size === stages.length, "must not repeat a stage"),
    source: text.optional(),
    verified: z.iso.date("must be a date YYYY-MM-DD").optional(),
    measured: z.strictObject({ report: text, bullet: text, class: text }).optional(),
  })
  .superRefine((value, ctx) => {
    for (const key of ["source", "verified"] as const) {
      if (value.kind === "knowledge" && value[key] === undefined) {
        ctx.addIssue({ code: "custom", path: [key], message: "is required for a knowledge rule" });
      }
      if (value.kind === "house" && value[key] !== undefined) {
        ctx.addIssue({ code: "custom", path: [key], message: "belongs to knowledge rules only" });
      }
    }
  });

export interface Rule {
  readonly id: string;
  readonly origin: Origin;
  /** The language pack, from `languages/<name>/`; null for a rule of no language. */
  readonly language: string | null;
  /** Where the rule lives, for messages and output: `rules/...`, a layer file or a rule's `file`. */
  readonly file: string;
  readonly kind: (typeof KINDS)[number];
  readonly paths: readonly string[];
  readonly stages: readonly Stage[];
  readonly source: string | null;
  readonly verified: string | null;
  readonly measured: {
    readonly report: string;
    readonly bullet: string;
    readonly class: string;
  } | null;
  readonly text: string;
}

export interface RuleSource {
  /** The path inside the rules directory, `/`-separated. */
  readonly relPath: string;
  readonly file: string;
  readonly content: string;
}

/** Whether a path inside a rules directory is a rule: a Markdown file other than README.md. */
export function isRuleFile(relPath: string): boolean {
  const name = relPath.slice(relPath.lastIndexOf("/") + 1);
  return name.endsWith(".md") && name !== "README.md";
}

/** The text with LF line ends: a rule file checked out with CRLF injects the same text. */
function lf(text: string): string {
  return text.replace(/\r\n/g, "\n");
}

/** The text of a Markdown file without a leading `---` frontmatter block, trimmed. */
export function ruleBody(content: string): string {
  return lf(splitFrontmatter(content)?.body ?? content.replace(/^\uFEFF/, "")).trim();
}

/** The pack rule, or a problem naming the field (the caller adds the file). */
export function parseRule(source: RuleSource): Rule | string {
  const segments = source.relPath.split("/");
  const id = (segments.at(-1) ?? "").replace(/\.md$/, "");
  if (!ID.test(id)) return `id ${JSON.stringify(id)} must be letters, digits and -`;
  const read = readFrontmatter(source.content);
  if ("fault" in read) {
    switch (read.fault) {
      case "missing":
        return "no frontmatter: the file must start with a --- block";
      case "yaml":
        return `frontmatter is not valid YAML: ${read.message}`;
      case "not-mapping":
        return "frontmatter must be a mapping";
    }
  }
  const result = Frontmatter.safeParse(read.data);
  if (!result.success) {
    return result.error.issues
      .map((issue) => `${issue.path.join(".") || "frontmatter"}: ${issue.message}`)
      .join("; ");
  }
  const body = lf(read.body).trim();
  if (body === "") return "the rule text after the frontmatter is empty";
  const front = result.data;
  return {
    id,
    origin: "bdk",
    language: segments[0] === "languages" && segments.length >= 3 ? (segments[1] ?? null) : null,
    file: source.file,
    kind: front.kind,
    paths: front.paths,
    stages: front.stages,
    source: front.source ?? null,
    verified: front.verified ?? null,
    measured: front.measured ?? null,
    text: body,
  };
}
