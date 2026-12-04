// The `---` frontmatter of a Markdown file (ADR-0009, shared because adr, plan and rules read
// records with a YAML frontmatter). One reader, so a block one command accepts every command
// accepts; each caller words its own problems.

import { parse, YAMLParseError } from "yaml";

/**
 * A leading `---` line, the YAML lines, a closing `---` line. A byte order mark, CRLF line ends
 * and blanks after a fence are accepted; the block may be empty.
 */
const FENCE = /^\uFEFF?---[ \t]*\r?\n(?:([\s\S]*?)\r?\n)?---[ \t]*(?:\r?\n|$)/;

export interface Split {
  /** The YAML text between the fences. */
  readonly yaml: string;
  /** The text after the closing fence, as written. */
  readonly body: string;
}

/** The frontmatter block and the text after it; undefined when the text has no closed block. */
export function splitFrontmatter(text: string): Split | undefined {
  const match = FENCE.exec(text);
  if (match === null) return undefined;
  return { yaml: match[1] ?? "", body: text.slice(match[0].length) };
}

export type Frontmatter =
  | { readonly data: Readonly<Record<string, unknown>>; readonly body: string }
  | { readonly fault: "missing" }
  | { readonly fault: "yaml"; readonly message: string }
  | { readonly fault: "not-mapping" };

/**
 * The frontmatter as a mapping and the text after it, or why it is none: no closed block
 * (`missing`), YAML that does not parse (`yaml`, with the parser's message) or YAML that is not a
 * mapping (`not-mapping`). An empty block is an empty mapping.
 */
export function readFrontmatter(text: string): Frontmatter {
  const split = splitFrontmatter(text);
  if (split === undefined) return { fault: "missing" };
  let data: unknown;
  try {
    data = parse(split.yaml);
  } catch (error) {
    if (error instanceof YAMLParseError) return { fault: "yaml", message: error.message };
    throw error;
  }
  data ??= {};
  if (typeof data !== "object" || Array.isArray(data)) return { fault: "not-mapping" };
  return { data: data as Record<string, unknown>, body: split.body };
}
