// The comments of a source file, by language (`docs/bdk/concepts/run-state.md`): a small lexer that
// skips string, character, template and regular expression literals, so a `//` inside a URL is
// no comment, and finds the comment spans whose lines a diff added.

/** A string literal: its delimiters, whether a backslash escapes, whether it may span lines. */
interface Quote {
  readonly open: string;
  readonly close: string;
  readonly escapes: boolean;
  readonly multiline: boolean;
  /** A JavaScript template: `${` opens code inside it. */
  readonly template?: boolean;
}

/** How a span knows it documents a declaration rather than explaining code. */
type Doc = "none" | "doc-markers" | "go" | "python";

interface Syntax {
  readonly language: string;
  readonly line: readonly string[];
  readonly block: readonly (readonly [string, string])[];
  readonly quotes: readonly Quote[];
  /** `'` opens a character literal only when it closes after one character or escape. */
  readonly chars?: boolean;
  /** A `/` where an expression starts opens a regular expression literal. */
  readonly regex?: boolean;
  /** `#` opens a comment only at the line start or after whitespace (`$#` is no comment). */
  readonly hashAfterSpace?: boolean;
  /** The openers of a doc comment, for `doc-markers`. */
  readonly docMarkers?: readonly string[];
  readonly doc: Doc;
}

const q = (open: string, close = open, escapes = true, multiline = false): Quote => ({
  open,
  close,
  escapes,
  multiline,
});
const SLASHES = ["//"];
const C_BLOCK = [["/*", "*/"]] as const;
const C_QUOTES = [q('"')];

const JS: Omit<Syntax, "language"> = {
  line: SLASHES,
  block: C_BLOCK,
  quotes: [q('"'), q("'"), { ...q("`", "`", true, true), template: true }],
  regex: true,
  docMarkers: ["/**"],
  doc: "doc-markers",
};

const C_LIKE = (docMarkers: readonly string[], quotes: readonly Quote[] = C_QUOTES) => ({
  line: SLASHES,
  block: C_BLOCK,
  quotes,
  chars: true,
  docMarkers,
  doc: "doc-markers" as const,
});

const TRIPLE = q('"""', '"""', true, true);

const SYNTAXES: Readonly<Record<string, Syntax>> = Object.fromEntries(
  (
    [
      [["ts", "tsx", "mts", "cts"], { language: "typescript", ...JS }],
      [["js", "jsx", "mjs", "cjs"], { language: "javascript", ...JS }],
      [
        ["py", "pyi"],
        {
          language: "python",
          line: ["#"],
          block: [],
          quotes: [TRIPLE, q("'''", "'''", true, true), q('"'), q("'")],
          doc: "python",
        },
      ],
      [
        ["go"],
        {
          language: "go",
          line: SLASHES,
          block: C_BLOCK,
          quotes: [q('"'), q("`", "`", false, true)],
          chars: true,
          doc: "go",
        },
      ],
      [["rs"], { language: "rust", ...C_LIKE(["///", "//!", "/**", "/*!"]) }],
      [["java"], { language: "java", ...C_LIKE(["/**"], [TRIPLE, q('"')]) }],
      [["kt", "kts"], { language: "kotlin", ...C_LIKE(["/**"], [TRIPLE, q('"')]) }],
      [["scala"], { language: "scala", ...C_LIKE(["/**"], [TRIPLE, q('"')]) }],
      [["c", "h"], { language: "c", ...C_LIKE(["/**", "/*!", "///", "//!"]) }],
      [
        ["cc", "cpp", "cxx", "hh", "hpp", "hxx"],
        { language: "cpp", ...C_LIKE(["/**", "/*!", "///", "//!"]) },
      ],
      [["cs"], { language: "csharp", ...C_LIKE(["///", "/**"], [TRIPLE, q('"')]) }],
      [["swift"], { language: "swift", ...C_LIKE(["///", "/**"], [TRIPLE, q('"')]) }],
      [
        ["php"],
        {
          language: "php",
          line: ["//", "#"],
          block: C_BLOCK,
          quotes: [q('"', '"', true, true), q("'", "'", true, true)],
          docMarkers: ["/**"],
          doc: "doc-markers",
        },
      ],
      [
        ["rb"],
        {
          language: "ruby",
          line: ["#"],
          block: [],
          quotes: [q('"', '"', true, true), q("'", "'", true, true)],
          doc: "none",
        },
      ],
      [
        ["sh", "bash", "zsh"],
        {
          language: "shell",
          line: ["#"],
          block: [],
          quotes: [q('"', '"', true, true), q("'", "'", false, true)],
          hashAfterSpace: true,
          doc: "none",
        },
      ],
      [
        ["sql"],
        { language: "sql", line: ["--"], block: C_BLOCK, quotes: [q("'"), q('"')], doc: "none" },
      ],
      [
        ["css"],
        { language: "css", line: [], block: C_BLOCK, quotes: [q('"'), q("'")], doc: "none" },
      ],
      [
        ["scss", "less"],
        {
          language: "scss",
          line: SLASHES,
          block: C_BLOCK,
          quotes: [q('"'), q("'")],
          doc: "none",
        },
      ],
    ] as const
  ).flatMap(([extensions, syntax]) => extensions.map((extension) => [extension, syntax])),
);

/** The syntax of a path by its extension, or undefined for a language without one here. */
export function syntaxOf(path: string): Syntax | undefined {
  const name = path.slice(path.lastIndexOf("/") + 1);
  const dot = name.lastIndexOf(".");
  return dot <= 0 ? undefined : SYNTAXES[name.slice(dot + 1).toLowerCase()];
}

/** A comment as it stands in the file, `line` and `endLine` 1-based and inclusive. */
export interface Comment {
  readonly line: number;
  readonly endLine: number;
  /** Documents the declaration it stands on, as the language's doc tooling reads it. */
  readonly doc: boolean;
  /** Code stands before it on its first line. */
  readonly trailing: boolean;
  readonly text: string;
}

interface Token {
  readonly start: number;
  readonly end: number;
  readonly opener: string;
  /** A Python triple-quoted string, a comment only when it stands as a statement. */
  readonly string: boolean;
}

const REGEX_BEFORE = /[(,=:[!&|?{};+\-*%<>~^]/;
const REGEX_KEYWORD =
  /(?:^|[^\w$])(?:return|typeof|instanceof|case|do|else|in|of|void|yield|await|delete|throw|new)$/;

function startsAt(source: string, i: number, text: string): boolean {
  return source.startsWith(text, i);
}

/** The end of a string literal opened at `i`, past its closing delimiter. */
function skipQuote(source: string, i: number, quote: Quote): number {
  let j = i + quote.open.length;
  while (j < source.length) {
    if (quote.escapes && source[j] === "\\") {
      j += 2;
      continue;
    }
    if (startsAt(source, j, quote.close)) return j + quote.close.length;
    if (!quote.multiline && source[j] === "\n") return j;
    j++;
  }
  return j;
}

/** The end of a regular expression literal opened at `i`, or undefined when it is a division. */
function skipRegex(source: string, i: number): number | undefined {
  let j = i + 1;
  let inClass = false;
  while (j < source.length && source[j] !== "\n") {
    const c = source[j];
    if (c === "\\") j++;
    else if (c === "[") inClass = true;
    else if (c === "]") inClass = false;
    else if (c === "/" && !inClass) return j + 1;
    j++;
  }
  return undefined;
}

function regexMayStart(source: string, i: number): boolean {
  let k = i - 1;
  while (k >= 0 && /\s/.test(source[k] ?? "")) k--;
  if (k < 0) return true;
  if (REGEX_BEFORE.test(source[k] ?? "")) return true;
  return REGEX_KEYWORD.test(source.slice(Math.max(0, k - 10), k + 1));
}

/** The comment tokens of `source`, plus Python's triple-quoted strings. */
function scan(source: string, syntax: Syntax): Token[] {
  const tokens: Token[] = [];
  const lineOpeners = [...syntax.line].sort((a, b) => b.length - a.length);
  const templateBraceDepths: number[] = [];
  let depth = 0;
  const shebangEnd = source.indexOf("\n");
  let i = startsAt(source, 0, "#!") ? (shebangEnd < 0 ? source.length : shebangEnd) : 0;

  const resumeTemplate = (from: number): number => {
    let j = from;
    while (j < source.length) {
      if (source[j] === "\\") {
        j += 2;
        continue;
      }
      if (source[j] === "`") return j + 1;
      if (startsAt(source, j, "${")) {
        templateBraceDepths.push(depth);
        depth++;
        return j + 2;
      }
      j++;
    }
    return j;
  };

  while (i < source.length) {
    const c = source[i] ?? "";
    const block = syntax.block.find(([open]) => startsAt(source, i, open));
    if (block !== undefined) {
      const close = source.indexOf(block[1], i + block[0].length);
      const end = close === -1 ? source.length : close + block[1].length;
      const opener = syntax.docMarkers?.find((marker) => startsAt(source, i, marker)) ?? block[0];
      const emptyBlock = end - i <= block[0].length + block[1].length;
      tokens.push({ start: i, end, opener: emptyBlock ? block[0] : opener, string: false });
      i = end;
      continue;
    }
    const line = lineOpeners.find(
      (open) =>
        startsAt(source, i, open) &&
        !(
          syntax.hashAfterSpace === true &&
          open === "#" &&
          i > 0 &&
          !/\s/.test(source[i - 1] ?? "")
        ),
    );
    if (line !== undefined) {
      const newline = source.indexOf("\n", i);
      const end = newline === -1 ? source.length : newline;
      const opener = syntax.docMarkers?.find((marker) => startsAt(source, i, marker)) ?? line;
      tokens.push({ start: i, end, opener, string: false });
      i = end;
      continue;
    }
    const quote = syntax.quotes.find((candidate) => startsAt(source, i, candidate.open));
    if (quote !== undefined) {
      if (quote.template === true) {
        i = resumeTemplate(i + 1);
        continue;
      }
      const end = skipQuote(source, i, quote);
      if (syntax.doc === "python" && quote.open.length === 3) {
        tokens.push({ start: i, end, opener: quote.open, string: true });
      }
      i = end;
      continue;
    }
    if (syntax.chars === true && c === "'") {
      const literal = /^'(?:\\.[^'\n]{0,8}|[^\\'\n])'/.exec(source.slice(i, i + 12));
      i += literal === null ? 1 : literal[0].length;
      continue;
    }
    if (syntax.regex === true && c === "/" && regexMayStart(source, i)) {
      const end = skipRegex(source, i);
      if (end !== undefined) {
        i = end;
        continue;
      }
    }
    if (c === "{") depth++;
    if (c === "}") {
      depth--;
      if (templateBraceDepths.at(-1) === depth) {
        templateBraceDepths.pop();
        i = resumeTemplate(i + 1);
        continue;
      }
    }
    i++;
  }
  return tokens;
}

/** The comments of a file's `source`, in order; consecutive whole-line comments are one. */
export function comments(source: string, syntax: Syntax): Comment[] {
  const starts = [0];
  for (let i = 0; i < source.length; i++) if (source[i] === "\n") starts.push(i + 1);
  const lineOf = (offset: number): number => {
    let low = 0;
    let high = starts.length - 1;
    while (low < high) {
      const mid = (low + high + 1) >> 1;
      if ((starts[mid] ?? 0) <= offset) low = mid;
      else high = mid - 1;
    }
    return low + 1;
  };
  const lines = source.split("\n");
  const before = (token: Token): string =>
    source.slice(starts[lineOf(token.start) - 1] ?? 0, token.start);
  const after = (token: Token): string => {
    const newline = source.indexOf("\n", token.end);
    return source.slice(token.end, newline === -1 ? source.length : newline);
  };

  const result: Comment[] = [];
  let open: { first: Token; last: Token; trailing: boolean } | undefined;
  const flush = (): void => {
    if (open === undefined) return;
    const line = lineOf(open.first.start);
    const endLine = lineOf(Math.max(open.first.start, open.last.end - 1));
    result.push({
      line,
      endLine,
      doc: isDoc(open.first, endLine, lines, syntax),
      trailing: open.trailing,
      text: source.slice(open.first.start, open.last.end),
    });
    open = undefined;
  };

  for (const token of scan(source, syntax)) {
    const trailing = before(token).trim() !== "";
    if (token.string) {
      const prefix = before(token).trim();
      const rest = after(token).trim();
      const statement = /^[rRuU]?$/.test(prefix) && (rest === "" || rest.startsWith("#"));
      if (!statement) continue;
      flush();
      open = { first: token, last: token, trailing: false };
      flush();
      continue;
    }
    const isLine = !syntax.block.some(([opener]) => source.startsWith(opener, token.start));
    const previous = open;
    const joins =
      previous !== undefined &&
      isLine &&
      !trailing &&
      !previous.trailing &&
      previous.last.opener === token.opener &&
      !syntax.block.some(([opener]) => source.startsWith(opener, previous.last.start)) &&
      lineOf(token.start) === lineOf(previous.last.start) + 1;
    if (joins) {
      open = { ...previous, last: token };
      continue;
    }
    flush();
    open = { first: token, last: token, trailing };
    if (!isLine) flush();
  }
  flush();
  return result;
}

/** Whether a comment opened by `first` and ending on `endLine` documents a declaration. */
function isDoc(first: Token, endLine: number, lines: readonly string[], syntax: Syntax): boolean {
  switch (syntax.doc) {
    case "doc-markers":
      return syntax.docMarkers?.includes(first.opener) ?? false;
    case "go": {
      const next = lines[endLine] ?? "";
      return /^(?:func|type|var|const|package)\b/.test(next);
    }
    case "python":
      return first.string && pythonDocstring(first, lines);
    case "none":
      return false;
  }
}

/** A triple-quoted statement first in a module, or right after a `def` or `class` header. */
function pythonDocstring(first: Token, lines: readonly string[]): boolean {
  let offset = 0;
  let index = 0;
  while (index < lines.length && offset + (lines[index]?.length ?? 0) < first.start) {
    offset += (lines[index]?.length ?? 0) + 1;
    index++;
  }
  for (let k = index - 1; k >= 0; k--) {
    const code = (lines[k] ?? "").trim();
    if (code === "" || code.startsWith("#")) continue;
    return code.endsWith(":");
  }
  return true;
}

/** The new-file line numbers a `git diff --unified=0` of one file adds. */
export function addedLines(diff: string): Set<number> {
  const added = new Set<number>();
  for (const match of diff.matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)) {
    const start = Number(match[1]);
    const count = match[2] === undefined ? 1 : Number(match[2]);
    for (let line = start; line < start + count; line++) added.add(line);
  }
  return added;
}

/** The comments of `source` that hold at least one line of `added`. */
export function newComments(source: string, syntax: Syntax, added: ReadonlySet<number>): Comment[] {
  return comments(source, syntax).filter((comment) => {
    for (let line = comment.line; line <= comment.endLine; line++) if (added.has(line)) return true;
    return false;
  });
}

export type { Syntax };
