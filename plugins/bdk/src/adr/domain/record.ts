// One architecture decision record of a BDK project (ADR-0028): its number from the file name,
// its title from the first heading, and its frontmatter, checked against the schema.

import { parse, parseDocument, YAMLParseError } from "yaml";
import { z } from "zod";

export const STATUSES = [
  "proposed",
  "accepted",
  "partially-implemented",
  "implemented",
  "superseded",
  "deprecated",
] as const;
export type Status = (typeof STATUSES)[number];

/** The statuses of a decision in force: the ones that bind the code. */
export const IN_FORCE: readonly Status[] = ["accepted", "partially-implemented", "implemented"];

/** A record file name: its number, a dash and a slug. */
const FILE = /^(\d+)-[^/]+\.md$/;

/** The number of a record file name; undefined for any other file. */
export function numberOf(name: string): number | undefined {
  const match = FILE.exec(name);
  return match?.[1] === undefined ? undefined : Number(match[1]);
}

/** `ADR-0007` for 7. */
export function idOf(number: number): string {
  return `ADR-${String(number).padStart(4, "0")}`;
}

/** The number an ADR reference names: `ADR-0007`, `0007`, `7` or the number 7. */
export function refNumber(ref: string): number | undefined {
  const match = /^(?:ADR-?)?0*(\d+)$/i.exec(ref.trim());
  return match?.[1] === undefined ? undefined : Number(match[1]);
}

const ref = z.union([z.number().int().positive(), z.string()]).transform((value, ctx) => {
  const number = typeof value === "number" ? value : refNumber(value);
  if (number === undefined || number === 0) {
    ctx.addIssue({ code: "custom", message: `${String(value)} names no ADR; write ADR-NNNN` });
    return z.NEVER;
  }
  return number;
});

/** One value or a list, as a list. */
function listOf<T extends z.ZodType>(item: T) {
  return z
    .union([item, z.array(item)])
    .optional()
    .transform((value) => (value === undefined ? [] : Array.isArray(value) ? value : [value]));
}

/** An issue or a pull request: a number, `#12`, `PROJ-3` or a URL. */
const reference = z
  .union([z.number().int().positive(), z.string().trim().min(1)])
  .transform(String);

const frontmatter = z.looseObject({
  status: z.enum(STATUSES),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "write the date as YYYY-MM-DD"),
  supersedes: listOf(ref),
  superseded_by: listOf(ref),
  governs: z
    .union([z.string().min(1), z.array(z.string().min(1)).min(1)])
    .optional()
    .transform((value) => (value === undefined ? null : Array.isArray(value) ? value : [value])),
  issues: listOf(reference),
  "implemented-by": listOf(reference),
});

/** A record whose frontmatter is valid. */
export interface Adr {
  readonly number: number;
  readonly id: string;
  /** Root-relative, `/`-separated. */
  readonly file: string;
  /** `global` or the module directory; null in the flat layout. */
  readonly module: string | null;
  readonly title: string;
  readonly status: Status;
  readonly date: string;
  readonly supersedes: readonly number[];
  readonly supersededBy: readonly number[];
  /** Path globs the decision binds; null when it binds the whole system. */
  readonly governs: readonly string[] | null;
  readonly issues: readonly string[];
  readonly implementedBy: readonly string[];
}

/** A record that cannot be read as an ADR, and why. */
export interface Unreadable {
  readonly number: number;
  readonly id: string;
  readonly file: string;
  readonly module: string | null;
  readonly problems: readonly string[];
}

export interface Source {
  readonly number: number;
  readonly file: string;
  readonly module: string | null;
  readonly text: string;
}

const FENCE = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/;

/** The frontmatter block and the body after it; null frontmatter when the text has none. */
export function splitFrontmatter(text: string): {
  readonly frontmatter: string | null;
  readonly body: string;
} {
  const match = FENCE.exec(text);
  if (match === null) return { frontmatter: null, body: text };
  return { frontmatter: match[1] ?? "", body: text.slice(match[0].length) };
}

/** The first `# ` heading without an `ADR-NNNN:` or `NNNN.` prefix; the file name without it. */
function titleOf(body: string, file: string): string {
  const heading = /^#[ \t]+(.+?)[ \t]*$/m.exec(body)?.[1];
  if (heading === undefined) return file.slice(file.lastIndexOf("/") + 1, -".md".length);
  return heading.replace(/^(?:ADR[- ]?\d+|\d+)[.:]?\s+/i, "");
}

export function readAdr(source: Source): Adr | Unreadable {
  const { number, file, module } = source;
  const id = idOf(number);
  const unreadable = (problems: readonly string[]): Unreadable => ({
    number,
    id,
    file,
    module,
    problems,
  });
  const { frontmatter: block, body } = splitFrontmatter(source.text);
  if (block === null) {
    return unreadable(["no frontmatter; add a --- block with at least status and date"]);
  }
  let data: unknown;
  try {
    data = parse(block);
  } catch (error) {
    if (error instanceof YAMLParseError) return unreadable([`frontmatter: ${error.message}`]);
    throw error;
  }
  const parsed = frontmatter.safeParse(data ?? {});
  if (!parsed.success) {
    return unreadable(
      parsed.error.issues.map((issue) => {
        const key = issue.path.length === 0 ? "frontmatter" : issue.path.join(".");
        return `${key}: ${issue.message}`;
      }),
    );
  }
  const value = parsed.data;
  return {
    number,
    id,
    file,
    module,
    title: titleOf(body, file),
    status: value.status,
    date: value.date,
    supersedes: value.supersedes,
    supersededBy: value.superseded_by,
    governs: value.governs,
    issues: value.issues,
    implementedBy: value["implemented-by"],
  };
}

export function isAdr(record: Adr | Unreadable): record is Adr {
  return !("problems" in record);
}

/** The frontmatter keys `bdk adr` writes; a key left undefined stays as written. */
export interface Fields {
  readonly status: Status;
  readonly issues?: readonly string[] | undefined;
  readonly implementedBy?: readonly string[] | undefined;
}

/**
 * The record's text with `status`, and `issues` and `implemented-by` when given and not empty,
 * set in its frontmatter; every other key, its comments and the body stay as written.
 */
export function withFields(text: string, fields: Fields): string {
  const match = FENCE.exec(text);
  if (match === null) throw new Error("the record has no frontmatter");
  const document = parseDocument(match[1] ?? "");
  document.set("status", fields.status);
  if (fields.issues !== undefined && fields.issues.length > 0) {
    document.set("issues", [...fields.issues]);
  }
  if (fields.implementedBy !== undefined && fields.implementedBy.length > 0) {
    document.set("implemented-by", [...fields.implementedBy]);
  }
  const yaml = document.toString({ lineWidth: 0, flowCollectionPadding: false });
  return `---\n${yaml}---\n${text.slice(match[0].length)}`;
}
