import { describe, expect, it } from "vitest";

import { checkAdrs } from "../domain/check.ts";
import type { CheckInput } from "../domain/check.ts";
import { renderIndex } from "../domain/index-table.ts";
import { idOf, isAdr, readAdr, refNumber, withFields } from "../domain/record.ts";
import type { Adr } from "../domain/record.ts";
import { binding } from "../domain/select.ts";
import { deriveStatus, withPr } from "../domain/status.ts";

// The pure rules of the adr slice (ADR-0028).

function adr(number: number, extra: Partial<Adr> = {}): Adr {
  return {
    number,
    id: idOf(number),
    file: `docs/adr/global/${String(number).padStart(4, "0")}-x.md`,
    module: "global",
    title: `Decision ${String(number)}`,
    status: "accepted",
    date: "2026-12-01",
    supersedes: [],
    supersededBy: [],
    governs: null,
    issues: [],
    implementedBy: [],
    ...extra,
  };
}

const source = (text: string) => ({
  number: 3,
  file: "docs/adr/api/0003-poll.md",
  module: "api",
  text,
});

describe("readAdr", () => {
  it("reads the frontmatter, normalises references and strips the ID from the title", () => {
    const record = readAdr(
      source(
        "---\nstatus: superseded\ndate: 2026-01-02\nsuperseded_by: ADR-0007\nsupersedes: [1, '0002']\ngoverns: src/api/**\nissues: [12, '#13']\nimplemented-by: '#40'\ndecision-makers: me\n---\n\n# ADR-0003: Poll the API\n\nBody.\n",
      ),
    );
    expect(record).toEqual({
      number: 3,
      id: "ADR-0003",
      file: "docs/adr/api/0003-poll.md",
      module: "api",
      title: "Poll the API",
      status: "superseded",
      date: "2026-01-02",
      supersedes: [1, 2],
      supersededBy: [7],
      governs: ["src/api/**"],
      issues: ["12", "#13"],
      implementedBy: ["#40"],
    });
  });

  it("reports a record without frontmatter", () => {
    const record = readAdr(source("# Poll\n"));
    expect(isAdr(record)).toBe(false);
    expect(record).toMatchObject({ problems: [expect.stringContaining("no frontmatter")] });
  });

  it("reports frontmatter that is not YAML or not a mapping", () => {
    expect(readAdr(source("---\nstatus: [\n---\n# X\n"))).toMatchObject({
      problems: [expect.stringMatching(/^frontmatter: /)],
    });
    expect(readAdr(source("---\n- accepted\n---\n# X\n"))).toMatchObject({
      problems: ["frontmatter: must be a mapping of keys to values"],
    });
  });

  it("reports each invalid field", () => {
    const record = readAdr(source("---\nstatus: done\ndate: 4 May\nsupersedes: soon\n---\n# X\n"));
    expect(record).toMatchObject({
      problems: [
        expect.stringMatching(/^status:/),
        expect.stringMatching(/^date: write the date as YYYY-MM-DD/),
        expect.stringMatching(/^supersedes/),
      ],
    });
  });

  it("falls back to the file name for a record without a heading", () => {
    expect(readAdr(source("---\nstatus: accepted\ndate: 2026-01-02\n---\nText.\n"))).toMatchObject({
      title: "0003-poll",
    });
  });
});

describe("refNumber", () => {
  it.each([
    ["ADR-0007", 7],
    ["adr-12", 12],
    ["0007", 7],
    ["7", 7],
    ["seven", undefined],
  ])("%s is %s", (ref, number) => {
    expect(refNumber(ref)).toBe(number);
  });
});

describe("withFields", () => {
  it("sets status and implemented-by, keeping other keys, comments and the body", () => {
    const text =
      "---\nstatus: accepted # set by bdk adr status\ndate: 2026-01-02\nissues: [12]\n---\n\n# Poll\n";
    expect(withFields(text, { status: "implemented", implementedBy: ["#40"] })).toBe(
      '---\nstatus: implemented # set by bdk adr status\ndate: 2026-01-02\nissues: [12]\nimplemented-by:\n  - "#40"\n---\n\n# Poll\n',
    );
  });

  it("sets issues and leaves an empty list unwritten", () => {
    const text = "---\nstatus: proposed\ndate: 2026-01-02\n---\n\n# Poll\n";
    expect(withFields(text, { status: "accepted", issues: ["#5", "#6"], implementedBy: [] })).toBe(
      '---\nstatus: accepted\ndate: 2026-01-02\nissues:\n  - "#5"\n  - "#6"\n---\n\n# Poll\n',
    );
  });
});

describe("renderIndex", () => {
  it("lists every record by number, linked relative to the index, with status, module and governs", () => {
    const text = renderIndex(
      [
        adr(2, {
          module: "api",
          file: "docs/adr/api/0002-b.md",
          governs: ["src/api/**"],
          title: "A | B",
        }),
        adr(1, { status: "superseded", supersededBy: [2] }),
      ],
      "docs/adr/README.md",
    );
    expect(text).toContain("| ID | Title | Status | Date | Module | Governs |");
    expect(text).toContain(
      "| [ADR-0001](global/0001-x.md) | Decision 1 | superseded by ADR-0002 | 2026-12-01 | global | - |\n| [ADR-0002](api/0002-b.md) | A \\| B | accepted | 2026-12-01 | api | `src/api/**` |",
    );
  });
});

describe("checkAdrs", () => {
  const base = (records: CheckInput["records"], extra: Partial<CheckInput> = {}): CheckInput => {
    const expected = renderIndex(records.filter(isAdr), "docs/adr/README.md");
    return {
      records,
      misplaced: [],
      index: { file: "docs/adr/README.md", text: expected },
      expected,
      modules: null,
      ...extra,
    };
  };
  const checks = (input: CheckInput) =>
    checkAdrs(input).map((problem) => [problem.check, problem.adr]);

  it("passes a consistent set and an empty project", () => {
    expect(checkAdrs(base([adr(1), adr(2)]))).toEqual([]);
    expect(checkAdrs(base([], { index: { file: "docs/adr/README.md", text: undefined } }))).toEqual(
      [],
    );
  });

  it("finds a missing and a stale index", () => {
    const records = [adr(1)];
    expect(
      checks(base(records, { index: { file: "docs/adr/README.md", text: undefined } })),
    ).toEqual([["index", null]]);
    expect(checks(base(records, { index: { file: "docs/adr/README.md", text: "old\n" } }))).toEqual(
      [["index", null]],
    );
  });

  it("finds a non-reciprocal supersession in both directions and a dangling reference", () => {
    expect(checks(base([adr(1), adr(2, { supersedes: [1] })]))).toEqual([
      ["supersession", "ADR-0002"],
    ]);
    expect(checks(base([adr(1, { status: "superseded", supersededBy: [2] }), adr(2)]))).toEqual([
      ["supersession", "ADR-0001"],
    ]);
    expect(checks(base([adr(2, { supersedes: [9] })]))).toEqual([["supersession", "ADR-0002"]]);
    expect(
      checkAdrs(
        base([adr(1, { status: "superseded", supersededBy: [2] }), adr(2, { supersedes: [1] })]),
      ),
    ).toEqual([]);
  });

  it("finds a status that does not match superseded_by", () => {
    expect(checks(base([adr(1, { status: "superseded" })]))).toEqual([
      ["supersession", "ADR-0001"],
    ]);
    expect(checks(base([adr(1, { supersededBy: [2] }), adr(2, { supersedes: [1] })]))).toEqual([
      ["supersession", "ADR-0001"],
    ]);
  });

  it("finds an implemented-by that contradicts the status", () => {
    expect(
      checks(
        base([
          adr(1, { status: "proposed", implementedBy: ["#3"] }),
          adr(2, { status: "implemented" }),
          adr(3, { status: "partially-implemented" }),
          adr(4, { status: "accepted", implementedBy: ["#3"] }),
        ]),
      ),
    ).toEqual([
      ["implemented-by", "ADR-0001"],
      ["implemented-by", "ADR-0002"],
      ["implemented-by", "ADR-0003"],
    ]);
  });

  it("finds unreadable records, misplaced files and a number used twice", () => {
    const unreadable = {
      number: 1,
      id: "ADR-0001",
      file: "docs/adr/api/0001-y.md",
      module: "api",
      problems: ["no frontmatter"],
    };
    expect(checks(base([adr(1), unreadable], { misplaced: ["docs/adr/0005-z.md"] }))).toEqual([
      ["record", "ADR-0001"],
      ["layout", null],
      ["number", "ADR-0001"],
    ]);
  });

  it("finds a module directory missing from the module map, once per directory", () => {
    const records = [
      adr(1, { module: "billing" }),
      adr(2, { module: "billing" }),
      adr(3, { module: "api" }),
    ];
    expect(checks(base(records, { modules: ["api"] }))).toEqual([["module", "ADR-0001"]]);
    expect(checks(base(records, { modules: null }))).toEqual([]);
  });
});

describe("deriveStatus", () => {
  const record = adr(1, { issues: ["#12", "13"] });

  it("derives accepted, partially-implemented and implemented from the closed issues", () => {
    expect(deriveStatus(record, [], ["12", "#13"])).toEqual({ ok: true, status: "accepted" });
    expect(deriveStatus(record, ["12"], ["13"])).toEqual({
      ok: true,
      status: "partially-implemented",
    });
    expect(deriveStatus(record, ["#12", "#13"], [])).toEqual({ ok: true, status: "implemented" });
  });

  it("needs a state for every issue and refuses an issue the record does not list", () => {
    expect(deriveStatus(record, ["12"], [])).toEqual({ ok: false, missing: ["13"], unknown: [] });
    expect(deriveStatus(record, ["12", "13", "99"], [])).toEqual({
      ok: false,
      missing: [],
      unknown: ["99"],
    });
  });

  it("matches the references bdk tracker states prints and issue URLs", () => {
    expect(
      deriveStatus(record, ["acme/ledger#12", "https://github.com/acme/ledger/issues/13"], []),
    ).toEqual({ ok: true, status: "implemented" });
    expect(deriveStatus(adr(1, { issues: ["LEDG-7"] }), ["LEDG-7"], [])).toEqual({
      ok: true,
      status: "implemented",
    });
  });

  it("keeps the status of a record without issues", () => {
    expect(deriveStatus(adr(1, { status: "partially-implemented" }), [], [])).toEqual({
      ok: true,
      status: "partially-implemented",
    });
  });
});

describe("withPr", () => {
  it("appends a pull request once", () => {
    expect(withPr(["#40"], "#41")).toEqual(["#40", "#41"]);
    expect(withPr(["#40"], "40")).toEqual(["#40"]);
    expect(withPr(["#40"], undefined)).toEqual(["#40"]);
  });
});

describe("binding", () => {
  const adrs = [
    adr(1),
    adr(2, { governs: ["src/api/**"] }),
    adr(3, { governs: ["src/ui/**"] }),
    adr(4, { status: "superseded", supersededBy: [5] }),
    adr(5, { status: "proposed" }),
  ];

  it("selects the records in force whose governs matches, and those without governs", () => {
    expect(binding(adrs, ["src/api/client.ts"]).map((each) => [each.id, each.matched])).toEqual([
      ["ADR-0001", []],
      ["ADR-0002", ["src/api/client.ts"]],
    ]);
  });

  it("selects every record in force without paths", () => {
    expect(binding(adrs, []).map((each) => each.id)).toEqual(["ADR-0001", "ADR-0002", "ADR-0003"]);
  });
});
