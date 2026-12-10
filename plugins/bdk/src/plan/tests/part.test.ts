import { describe, expect, it } from "vitest";

import {
  readAcs,
  readIssueAcs,
  countTasks,
  partId,
  readIssueScenarios,
  readPart,
  readScenarios,
  readVerifiedBy,
} from "../domain/part.ts";

// Part files, their measures and present scenarios (`docs/bdk/concepts/stages.md`).

const front = (id: string, extra = ""): string =>
  `---\nid: ${id}\ndepends-on: []\nfiles:\n  - src/a.ts\n${extra}---\n`;

const TASKS = "\n## Tasks\n\n1. first\n2. second\n";

describe("partId", () => {
  it("takes two digits and .md", () => {
    expect(partId("01.md")).toBe("01");
    expect(partId("1.md")).toBeUndefined();
    expect(partId("001.md")).toBeUndefined();
    expect(partId("02-login.md")).toBeUndefined();
    expect(partId("01.txt")).toBeUndefined();
  });
});

describe("readPart", () => {
  it("reads a valid part", () => {
    const text = `${front('"01"')}\n# Part 01: x\n${TASKS}`;
    expect(readPart("01", text)).toEqual({
      id: "01",
      dependsOn: [],
      files: ["src/a.ts"],
      tasks: 2,
      bytes: new TextEncoder().encode(text).length,
      scenarios: [],
      acs: [],
      verifiedBy: [],
      faults: [],
    });
  });

  it("counts bytes, not characters", () => {
    const text = `${front('"01"')}ż${TASKS}`;
    expect(readPart("01", text).bytes).toBe(text.length + 1);
  });

  it("reports a missing frontmatter", () => {
    const part = readPart("01", `# Part 01${TASKS}`);
    expect(part.faults).toEqual(["has no frontmatter between --- lines"]);
    expect(part).toMatchObject({ dependsOn: [], files: [], tasks: 2 });
  });

  it("reports frontmatter that is not YAML or not a mapping", () => {
    expect(readPart("01", "---\nid: [\n---\n").faults[0]).toMatch(/^frontmatter is not YAML: /);
    expect(readPart("01", "---\n- a\n---\n").faults).toEqual(["frontmatter is not a mapping"]);
  });

  it("reads an empty frontmatter as one without keys", () => {
    expect(readPart("01", "---\n---\n").faults).toEqual([
      'id is missing, not the quoted file stem "01"',
      "depends-on is missing; use [] for none",
      "files is missing",
    ]);
  });

  it("names an unquoted id and an id that is not the stem", () => {
    expect(readPart("01", front("01")).faults).toEqual(['id is 1, not the quoted file stem "01"']);
    expect(readPart("01", front('"02"')).faults).toEqual([
      'id is "02", not the quoted file stem "01"',
    ]);
    expect(readPart("01", "---\ndepends-on: []\nfiles: [a]\n---\n").faults).toEqual([
      'id is missing, not the quoted file stem "01"',
    ]);
  });

  it("checks depends-on", () => {
    const text = '---\nid: "02"\ndepends-on: [01]\nfiles: [a]\n---\n';
    expect(readPart("02", text).faults).toEqual(["depends-on is not a list of quoted part ids"]);
    const missing = readPart("02", '---\nid: "02"\nfiles: [a]\n---\n');
    expect(missing.faults).toEqual(["depends-on is missing; use [] for none"]);
  });

  it("rejects isolation, whatever its value", () => {
    for (const value of ["worktree", "shared", "x"]) {
      const text = `---\nid: "01"\ndepends-on: []\nisolation: ${value}\nfiles: [a]\n---\n`;
      expect(readPart("01", text).faults).toEqual([
        "isolation is no longer a part key: parts run one after another in the main checkout; remove it",
      ]);
    }
  });

  it("keeps the readable keys of a part with faults", () => {
    const part = readPart(
      "02",
      '---\nid: "02"\ndepends-on: ["01"]\nisolation: x\nfiles: [a]\n---\n',
    );
    expect(part).toMatchObject({ dependsOn: ["01"], files: ["a"] });
  });

  it("checks every path in files", () => {
    const text = [
      "---",
      'id: "01"',
      "depends-on: []",
      "files:",
      "  - src/**/*.ts",
      "  - src/api/",
      "  - /etc/passwd",
      "  - ../other/x.ts",
      "  - app/[id]/page.tsx",
      "  - app/[id]/page.tsx",
      "---",
    ].join("\n");
    const part = readPart("01", text);
    expect(part.faults).toEqual([
      "files holds src/**/*.ts, a glob, not a file path",
      "files holds src/api/, a directory, not a file path",
      "files holds /etc/passwd, an absolute path, not a repository-relative one",
      "files holds ../other/x.ts, a path with a .. segment",
    ]);
    expect(part.files).toEqual([
      "src/**/*.ts",
      "src/api/",
      "/etc/passwd",
      "../other/x.ts",
      "app/[id]/page.tsx",
    ]);
  });

  it("rejects files that is missing, empty or not a list of strings", () => {
    const base = '---\nid: "01"\ndepends-on: []\n';
    expect(readPart("01", `${base}---\n`).faults).toEqual(["files is missing"]);
    expect(readPart("01", `${base}files: []\n---\n`).faults).toEqual(["files is empty"]);
    expect(readPart("01", `${base}files: src/a.ts\n---\n`).faults).toEqual([
      "files is not a list of paths",
    ]);
  });
});

describe("countTasks", () => {
  it("counts numbered items under ## Tasks up to the next level-two heading", () => {
    const text = [
      "## Goal",
      "1. not a task",
      "## Tasks",
      "1. one",
      "   1. nested, not counted",
      "2) two",
      "### Detail",
      "3. three",
      "10. ten",
      "## After",
      "4. not a task",
    ].join("\n");
    expect(countTasks(text)).toBe(4);
  });

  it("skips fenced code blocks", () => {
    const text = ["## Tasks", "1. one", "```", "2. in code", "## Not a heading", "```", "2. two"];
    expect(countTasks(text.join("\n"))).toBe(2);
  });

  it("stops at a level-one heading and ignores a list item without a space", () => {
    expect(countTasks("## Tasks\n1.no\n1. yes\n# Next\n2. no")).toBe(1);
  });

  it("is zero without a Tasks section", () => {
    expect(countTasks("## Goal\n1. a\n")).toBe(0);
  });
});

describe("readScenarios", () => {
  it("reads the scenario names and their marker under ## Acceptance scenarios", () => {
    const text = [
      "## Goal",
      "- `ledger` / Requirement: Total / Scenario: Not a scenario of the part",
      "## Acceptance scenarios",
      "",
      "- `ledger` / Requirement: Total / Scenario: Empty ledger (behaviour present)",
      "- `ledger` / Requirement: Total / Scenario: Count flag",
      "- None.",
      "```",
      "- `ledger` / Requirement: Total / Scenario: In code",
      "```",
      "## Tasks",
      "1. x",
    ].join("\n");
    expect(readScenarios(text)).toEqual([
      { name: "Empty ledger", present: true },
      { name: "Count flag", present: false },
    ]);
  });
});

describe("readIssueScenarios", () => {
  it("reads the ### headings under ## Acceptance scenarios, outside code", () => {
    const text = [
      "## Proposal",
      "### Intent",
      "## Acceptance scenarios",
      "",
      "### Export skips void entries",
      "- WHEN the ledger holds a void entry",
      "- THEN the export skips it",
      "#### Not a scenario",
      "### Header row ###",
      "```",
      "### In code",
      "```",
      "## Key decisions",
      "### D1: CSV",
    ].join("\n");
    expect(readIssueScenarios(text)).toEqual(["Export skips void entries", "Header row"]);
  });

  it("is empty for None. and undefined without the section", () => {
    expect(readIssueScenarios("## Acceptance scenarios\n\nNone.\n")).toEqual([]);
    expect(readIssueScenarios("## Proposal\n### Acceptance scenarios\n")).toBeUndefined();
  });
});

describe("readIssueAcs and readAcs", () => {
  it("reads the AC ids under ## Proposal / ### Acceptance, without a struck one", () => {
    const text = [
      "## Proposal",
      "### Intent",
      "- AC-9 not here",
      "### Acceptance",
      "- AC-1 counts",
      "* ~~AC-2 dropped~~ (SL-1)",
      "- AC-3 prints",
      "## Key decisions",
      "### Acceptance",
      "- AC-4 not here",
    ].join("\n");
    expect(readIssueAcs(text)).toEqual(["AC-1", "AC-3"]);
  });

  it("reads the AC ids a part owns under ## Acceptance scenarios", () => {
    const text =
      "## Goal\n- AC-9\n## Acceptance scenarios\n- AC-1: counts\n- AC-2\n- Scenario: S\n";
    expect(readAcs(text)).toEqual(["AC-1", "AC-2"]);
  });
});

describe("readVerifiedBy", () => {
  it("reads every Verified by: line under ## Tasks, several per task included", () => {
    const text = [
      "## Acceptance scenarios",
      "- Verified by: not a task line",
      "## Tasks",
      "1. one",
      "   - File: src/a.ts",
      "   - Verified by: ledger / Scenario: Count flag; src/a.test.ts  ",
      "   - Verified by: ledger / Scenario: Empty ledger; it passes at its first run, the behaviour is present",
      "2. two",
      "   - Verified by:",
    ].join("\n");
    expect(readVerifiedBy(text)).toEqual([
      "ledger / Scenario: Count flag; src/a.test.ts",
      "ledger / Scenario: Empty ledger; it passes at its first run, the behaviour is present",
      "",
    ]);
  });
});
