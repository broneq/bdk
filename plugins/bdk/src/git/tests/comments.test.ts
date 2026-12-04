import { describe, expect, it } from "vitest";

import { addedLines, comments, newComments, syntaxOf } from "../domain/comments.ts";
import type { Syntax } from "../domain/comments.ts";

// Comment extraction of `bdk git comments` (`docs/bdk/concepts/run-state.md`), per language.

function syntax(path: string): Syntax {
  const found = syntaxOf(path);
  if (found === undefined) throw new Error(`no syntax for ${path}`);
  return found;
}

function found(path: string, source: string) {
  return comments(source, syntax(path)).map(({ line, endLine, doc, trailing, text }) => ({
    line,
    endLine,
    doc,
    trailing,
    text,
  }));
}

describe("syntaxOf", () => {
  it.each([
    ["src/a.ts", "typescript"],
    ["src/A.TSX", "typescript"],
    ["bin/cli.mjs", "javascript"],
    ["app/main.py", "python"],
    ["cmd/main.go", "go"],
    ["src/lib.rs", "rust"],
    ["scripts/x.sh", "shell"],
    ["Main.java", "java"],
  ])("%s is %s", (path, language) => {
    expect(syntaxOf(path)?.language).toBe(language);
  });

  it.each(["README.md", "data.json", "Makefile", ".gitignore", "config.yaml"])(
    "%s has no comment syntax here",
    (path) => {
      expect(syntaxOf(path)).toBeUndefined();
    },
  );
});

describe("TypeScript", () => {
  it("joins whole-line comments on consecutive lines and keeps a trailing one apart", () => {
    const source = [
      "// first",
      "// second",
      "const a = 1; // why a is 1",
      "",
      "// alone",
      "const b = 2;",
    ].join("\n");
    expect(found("a.ts", source)).toEqual([
      { line: 1, endLine: 2, doc: false, trailing: false, text: "// first\n// second" },
      { line: 3, endLine: 3, doc: false, trailing: true, text: "// why a is 1" },
      { line: 5, endLine: 5, doc: false, trailing: false, text: "// alone" },
    ]);
  });

  it("marks /** */ as doc and /* */ as a plain block", () => {
    const source = ["/** Adds. */", "export function add() {}", "/* plain", "   block */"].join(
      "\n",
    );
    expect(found("a.ts", source)).toEqual([
      { line: 1, endLine: 1, doc: true, trailing: false, text: "/** Adds. */" },
      { line: 3, endLine: 4, doc: false, trailing: false, text: "/* plain\n   block */" },
    ]);
  });

  it("finds no comment inside strings, templates and regular expressions", () => {
    const source = [
      "const url = \"https://example.com\"; const s = '/* no */';",
      "const t = `a // ${b ? `c // ${d}` : '//'} /* e */`;",
      "const r = /\\/\\/[/*]/g; const q = x / 2 / y;",
      "const k = 1; // real",
    ].join("\n");
    expect(found("a.ts", source).map((c) => c.text)).toEqual(["// real"]);
  });

  it("reads an eslint directive and a licence header as comments for the model to judge", () => {
    const source = [
      "// SPDX-License-Identifier: MIT",
      "",
      "// eslint-disable-next-line no-console -- the CLI prints its result",
      "console.log(1);",
    ].join("\n");
    expect(found("a.ts", source).map((c) => c.line)).toEqual([1, 3]);
  });

  it("skips a shebang", () => {
    expect(found("cli.js", "#!/usr/bin/env node\n// note\n")).toEqual([
      { line: 2, endLine: 2, doc: false, trailing: false, text: "// note" },
    ]);
  });
});

describe("Python", () => {
  it("finds # comments but not # inside strings", () => {
    const source = ['x = "# no"  # yes', "# alone", "# together", "y = '#'"].join("\n");
    expect(found("a.py", source)).toEqual([
      { line: 1, endLine: 1, doc: false, trailing: true, text: "# yes" },
      { line: 2, endLine: 3, doc: false, trailing: false, text: "# alone\n# together" },
    ]);
  });

  it("reads a docstring as doc and a free-standing string as a comment", () => {
    const source = [
      '"""Module doc."""',
      "def f(a):",
      '    """Adds one.',
      '    """',
      "    a += 1",
      "    '''explains the next line'''",
      '    s = """not a comment"""',
      "    return a",
    ].join("\n");
    expect(found("a.py", source)).toEqual([
      { line: 1, endLine: 1, doc: true, trailing: false, text: '"""Module doc."""' },
      { line: 3, endLine: 4, doc: true, trailing: false, text: '"""Adds one.\n    """' },
      { line: 6, endLine: 6, doc: false, trailing: false, text: "'''explains the next line'''" },
    ]);
  });
});

describe("Go", () => {
  it("marks a comment directly above a declaration as doc", () => {
    const source = [
      "// Package ledger reads entries.",
      "package ledger",
      "",
      "// Total sums the amounts.",
      "func Total() int {",
      "\t// add them up",
      '\ts := "// no"',
      "\tr := `/* raw",
      "\t*/`",
      "\tc := '/'",
      "\treturn 0 /* inline */",
      "}",
    ].join("\n");
    expect(found("a.go", source)).toEqual([
      { line: 1, endLine: 1, doc: true, trailing: false, text: "// Package ledger reads entries." },
      { line: 4, endLine: 4, doc: true, trailing: false, text: "// Total sums the amounts." },
      { line: 6, endLine: 6, doc: false, trailing: false, text: "// add them up" },
      { line: 11, endLine: 11, doc: false, trailing: true, text: "/* inline */" },
    ]);
  });
});

describe("other languages", () => {
  it("reads Rust /// as doc and keeps a lifetime from opening a literal", () => {
    const source = ["/// Adds.", "fn f<'a>(x: &'a str) -> char { 'x' } // note"].join("\n");
    expect(found("a.rs", source).map((c) => [c.text, c.doc])).toEqual([
      ["/// Adds.", true],
      ["// note", false],
    ]);
  });

  it("reads # in shell only at a word start", () => {
    const source = ['n=$#; s="# no"', "echo ${#n} # count", "# alone"].join("\n");
    expect(found("a.sh", source).map((c) => c.text)).toEqual(["# count", "# alone"]);
  });
});

describe("addedLines and newComments", () => {
  const diff = [
    "diff --git a/a.ts b/a.ts",
    "--- a/a.ts",
    "+++ b/a.ts",
    "@@ -1,0 +2,2 @@",
    "+// new",
    "+const b = 2;",
    "@@ -5 +7 @@",
    "-x",
    "+y",
    "@@ -9,2 +10,0 @@",
    "-gone",
    "-gone",
  ].join("\n");

  it("collects the new-file lines of every hunk", () => {
    expect([...addedLines(diff)].sort((a, b) => a - b)).toEqual([2, 3, 7]);
  });

  it("keeps a comment that holds an added line, whole", () => {
    const source = ["// old", "// new", "const b = 2;", "// untouched"].join("\n");
    expect(newComments(source, syntax("a.ts"), addedLines(diff))).toEqual([
      { line: 1, endLine: 2, doc: false, trailing: false, text: "// old\n// new" },
    ]);
  });
});
