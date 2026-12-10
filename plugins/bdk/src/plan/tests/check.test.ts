import { describe, expect, it } from "vitest";

import { CHECKS, PRESENT_ENDING, PROBLEMS, checkPlan } from "../domain/check.ts";
import type { Limits } from "../domain/check.ts";
import type { Part } from "../domain/part.ts";

// The plan checks (`docs/bdk/concepts/stages.md`): limits, present scenarios, dependencies and waves.

const LIMITS: Limits = { maxTasks: 5, maxFiles: 10, maxBytes: 8192, maxContextTokens: 120000 };

function part(id: string, over: Partial<Part> = {}): Part {
  return {
    id,
    dependsOn: [],
    files: [`src/${id}.ts`],
    tasks: 2,
    bytes: 1000,
    scenarios: [],
    acs: [],
    verifiedBy: [],
    patterns: [{ kind: "new" }],
    faults: [],
    ...over,
  };
}

const waves = (parts: readonly Part[]) =>
  checkPlan(parts, [], LIMITS).waves.map((wave) => `${String(wave.wave)}: ${wave.parts.join(" ")}`);

describe("checkPlan limits", () => {
  it("passes a value equal to its limit and reports one above it", () => {
    const files = Array.from({ length: 11 }, (_, i) => `src/f${String(i)}.ts`);
    const { problems } = checkPlan(
      [
        part("01", { tasks: 5, files: files.slice(0, 10), bytes: 8192 }),
        part("02", { tasks: 6, files, bytes: 9216, dependsOn: ["01"] }),
      ],
      [],
      LIMITS,
    );
    expect(problems).toEqual([
      { check: "max-tasks", parts: ["02"], message: "6 tasks, above plan.part.max-tasks 5" },
      { check: "max-files", parts: ["02"], message: "11 files, above plan.part.max-files 10" },
      {
        check: "max-bytes",
        parts: ["02"],
        message: "9216 bytes, above plan.part.max-bytes 8192",
      },
    ]);
  });

  it("applies the given limits", () => {
    const { problems } = checkPlan([part("01", { tasks: 6 })], [], { ...LIMITS, maxTasks: 7 });
    expect(problems).toEqual([]);
  });

  it("reports a part without tasks, an empty directory and stray files", () => {
    expect(checkPlan([part("01", { tasks: 0 })], [], LIMITS).problems).toEqual([
      { check: "no-tasks", parts: ["01"], message: "has no numbered task under ## Tasks" },
    ]);
    expect(checkPlan([], ["02-login.md"], LIMITS)).toEqual({
      parts: [],
      waves: [],
      verifyGroups: [],
      problems: [
        { check: "no-parts", parts: [], message: "the directory holds no part file NN.md" },
        { check: "name", parts: [], message: "02-login.md is not a part file; a part is NN.md" },
      ],
    });
  });
});

describe("checkPlan present scenarios", () => {
  const scenarios = [
    { name: "Empty ledger", present: true },
    { name: "Broken ledger", present: true },
    { name: "Total", present: false },
    { name: "Count flag", present: false },
  ];
  const problems = (verifiedBy: string[]) =>
    checkPlan([part("01", { scenarios, verifiedBy })], [], LIMITS).problems;

  it("passes a plan whose present scenarios each have a line with the ending", () => {
    expect(
      problems([
        "Scenario: Total, Scenario: Count flag; src/total.test.js",
        `Scenario: Empty ledger; no ledger.json prints \`Total: 0.00\`${PRESENT_ENDING}`,
        `Scenario: Broken ledger; \`{\` exits 2${PRESENT_ENDING}`,
      ]),
    ).toEqual([]);
  });

  it("reports a present scenario named only on a line without the ending, or in its middle", () => {
    expect(
      problems([
        "Scenario: Count flag, Scenario: Empty ledger; src/total.test.js",
        `Scenario: Broken ledger (it passes at its first run, the behaviour is present); src/total.test.js`,
        `Scenario: Total; src/total.test.js`,
      ]),
    ).toEqual([
      {
        check: "present-scenario",
        parts: ["01"],
        message: `scenario "Broken ledger" is marked (behaviour present), but no Verified by: line names it and ends "${PRESENT_ENDING}"`,
      },
      {
        check: "present-scenario",
        parts: ["01"],
        message: `scenario "Empty ledger" is marked (behaviour present), but no Verified by: line names it and ends "${PRESENT_ENDING}"`,
      },
    ]);
  });

  it("reports an unmarked scenario the line names, by whole names, not in its test", () => {
    const own = part("01", {
      scenarios: [
        { name: "Total of an empty ledger", present: true },
        { name: "Total", present: false },
        { name: "Count flag", present: false },
      ],
      verifiedBy: [
        `Scenario: Total of an empty ledger and Count flag; prints \`Total: 0.00\`, Totals${PRESENT_ENDING}`,
      ],
    });
    expect(checkPlan([own], [], LIMITS).problems).toEqual([
      {
        check: "present-scenario",
        parts: ["01"],
        message: `a Verified by: line that ends "${PRESENT_ENDING}" names "Count flag", which is not marked (behaviour present)`,
      },
    ]);
  });

  it("leaves a part without present scenarios alone, and keeps its wave", () => {
    const own = part("01", { scenarios: [{ name: "Total", present: false }], verifiedBy: [] });
    expect(checkPlan([own], [], LIMITS).problems).toEqual([]);
    const marked = part("01", { scenarios: [{ name: "Total", present: true }] });
    expect(checkPlan([marked], [], LIMITS).waves).toEqual([{ wave: 1, parts: ["01"] }]);
  });
});

describe("checkPlan waves", () => {
  it("layers parts by depends-on, in order", () => {
    expect(
      waves([
        part("04", { dependsOn: ["02", "03"] }),
        part("02", { dependsOn: ["01"] }),
        part("03", { dependsOn: ["01"] }),
        part("01"),
      ]),
    ).toEqual(["1: 01", "2: 02 03", "3: 04"]);
  });

  it("puts a part after the latest of its dependencies", () => {
    expect(
      waves([
        part("01"),
        part("02", { dependsOn: ["01"] }),
        part("03", { dependsOn: ["01", "02"] }),
      ]),
    ).toEqual(["1: 01", "2: 02", "3: 03"]);
  });

  it("reports a cycle once and leaves its parts and their dependents without a wave", () => {
    const result = checkPlan(
      [
        part("01"),
        part("02", { dependsOn: ["03"] }),
        part("03", { dependsOn: ["02"] }),
        part("04", { dependsOn: ["03"] }),
      ],
      [],
      LIMITS,
    );
    expect(result.problems).toEqual([
      {
        check: "cycle",
        parts: ["02", "03"],
        message: "parts 02 and 03 depend on each other in a cycle",
      },
    ]);
    expect(result.parts.map((p) => [p.id, p.wave])).toEqual([
      ["01", 1],
      ["02", null],
      ["03", null],
      ["04", null],
    ]);
    expect(result.waves).toEqual([{ wave: 1, parts: ["01"] }]);
  });

  it("finds a longer cycle and a self-loop", () => {
    const { problems } = checkPlan(
      [
        part("01", { dependsOn: ["03"] }),
        part("02", { dependsOn: ["01"] }),
        part("03", { dependsOn: ["02"] }),
        part("04", { dependsOn: ["04"] }),
      ],
      [],
      LIMITS,
    );
    expect(problems.map((p) => [p.parts, p.message])).toEqual([
      [["01", "02", "03"], "parts 01, 02 and 03 depend on each other in a cycle"],
      [["04"], "part 04 depends on itself"],
    ]);
  });

  it("reports an unknown dependency and blocks the part and its dependents", () => {
    const result = checkPlan(
      [part("01"), part("02", { dependsOn: ["09"] }), part("03", { dependsOn: ["02"] })],
      [],
      LIMITS,
    );
    expect(result.problems).toEqual([
      {
        check: "unknown-dependency",
        parts: ["02"],
        message: "depends-on names 09, which is no part",
      },
    ]);
    expect(result.parts.map((p) => p.wave)).toEqual([1, null, null]);
  });

  it("gives a part with a frontmatter fault no wave", () => {
    const result = checkPlan([part("01", { faults: ["files is empty"] })], [], LIMITS);
    expect(result.problems).toEqual([
      { check: "frontmatter", parts: ["01"], message: "files is empty" },
    ]);
    expect(result.waves).toEqual([]);
  });
});

describe("checkPlan within a wave", () => {
  it("reports parts of one wave that list the same file, and accepts it across waves", () => {
    const { problems } = checkPlan(
      [
        part("01", { files: ["src/a.ts"] }),
        part("02", { dependsOn: ["01"], files: ["src/api/routes.ts", "src/a.ts"] }),
        part("03", { dependsOn: ["01"], files: ["src/api/routes.ts"] }),
      ],
      [],
      LIMITS,
    );
    expect(problems).toEqual([
      {
        check: "shared-file",
        parts: ["02", "03"],
        message: "parts 02 and 03 of wave 2 both list src/api/routes.ts",
      },
    ]);
  });

  it("orders problems by check, then part, then message", () => {
    const { problems } = checkPlan(
      [
        part("02", { tasks: 0, dependsOn: ["01"], files: ["x"] }),
        part("01", { tasks: 9 }),
        part("03", { dependsOn: ["03"], files: ["x"] }),
      ],
      ["a.md"],
      LIMITS,
    );
    expect(problems.map((p) => `${p.check} ${p.parts.join(",")}`)).toEqual([
      "name ",
      "no-tasks 02",
      "max-tasks 01",
      "cycle 03",
    ]);
  });
});

describe("checkPlan scenario coverage", () => {
  const ISSUE = ".bdk/runs/x/issue.md";
  const named = (...names: string[]) => ({
    scenarios: names.map((name) => ({ name, present: false })),
  });
  const coverage = (
    parts: readonly Part[],
    names: readonly string[] | undefined,
    acs: readonly string[] = [],
  ) => checkPlan(parts, [], LIMITS, { path: ISSUE, names, acs }).problems;

  it("passes a plan that names each scenario of the issue in one part", () => {
    expect(
      coverage(
        [part("01", named("Count flag")), part("02", named("Empty ledger", "Count flag (x)"))],
        ["Count flag", "Empty ledger", "Count flag (x)"],
      ),
    ).toEqual([]);
  });

  it("reports a scenario of the issue that no part names, by its name", () => {
    expect(coverage([part("01", named("Count flag"))], ["Count flag", "Void entries"])).toEqual([
      {
        check: "scenario-coverage",
        parts: [],
        message: `scenario "Void entries" of ${ISSUE} is named by no part`,
      },
    ]);
  });

  it("reports a part that names an unknown or renamed scenario, matching names exactly", () => {
    expect(coverage([part("01", named("Count Flag"))], ["Count flag"])).toEqual([
      {
        check: "scenario-coverage",
        parts: [],
        message: `scenario "Count flag" of ${ISSUE} is named by no part`,
      },
      {
        check: "scenario-coverage",
        parts: ["01"],
        message: `Scenario: Count Flag names no scenario of ${ISSUE}`,
      },
    ]);
  });

  it("reports a scenario two parts name, once, and a part naming it twice not at all", () => {
    expect(
      coverage(
        [part("01", named("Count flag", "Count flag")), part("02", named("Count flag"))],
        ["Count flag"],
      ),
    ).toEqual([
      {
        check: "scenario-coverage",
        parts: ["01", "02"],
        message:
          'scenario "Count flag" is named by parts 01 and 02; it belongs to exactly one part',
      },
    ]);
  });

  it("passes an issue with None. and parts without scenarios, and keeps the waves", () => {
    const checked = checkPlan([part("01")], [], LIMITS, { path: ISSUE, names: [], acs: [] });
    expect(checked.problems).toEqual([]);
    expect(checked.waves).toEqual([{ wave: 1, parts: ["01"] }]);
  });

  it("reports an issue with neither scenarios nor acceptance criteria", () => {
    expect(coverage([part("01", named("Count flag"))], undefined)).toEqual([
      {
        check: "scenario-coverage",
        parts: [],
        message: `${ISSUE} has no ## Acceptance scenarios and no AC-<n> under ## Proposal / ### Acceptance`,
      },
    ]);
  });

  describe("without scenarios, the parts own the AC ids (ADR-0038)", () => {
    const acs = (...ids: string[]) => ({ acs: ids });

    it("passes when each AC is named by one part, without the section or with None.", () => {
      const parts = [part("01", acs("AC-1")), part("02", acs("AC-2", "AC-3"))];
      expect(coverage(parts, undefined, ["AC-1", "AC-2", "AC-3"])).toEqual([]);
      expect(coverage(parts, [], ["AC-1", "AC-2", "AC-3"])).toEqual([]);
    });

    it("reports an AC no part names, one two parts name, and an unknown one", () => {
      expect(
        coverage([part("01", acs("AC-1", "AC-9")), part("02", acs("AC-1"))], undefined, [
          "AC-1",
          "AC-2",
        ]),
      ).toEqual([
        { check: "scenario-coverage", parts: [], message: `AC-2 of ${ISSUE} is named by no part` },
        {
          check: "scenario-coverage",
          parts: ["01", "02"],
          message: "AC-1 is named by parts 01 and 02; it belongs to exactly one part",
        },
        {
          check: "scenario-coverage",
          parts: ["01"],
          message: `AC-9 names no acceptance criterion of ${ISSUE}`,
        },
      ]);
    });

    it("reports a part that names an AC id while the issue has scenarios", () => {
      expect(
        coverage(
          [part("01", { ...named("Count flag"), ...acs("AC-1") })],
          ["Count flag"],
          ["AC-1"],
        ),
      ).toEqual([
        {
          check: "scenario-coverage",
          parts: ["01"],
          message: `names AC-1, but ${ISSUE} has scenarios: a part owns scenarios, not AC ids`,
        },
      ]);
    });
  });

  it("checks nothing of the scenarios without an issue", () => {
    expect(checkPlan([part("01", named("Anything"))], [], LIMITS).problems).toEqual([]);
  });
});

describe("PROBLEMS", () => {
  it("explains every check, in the order of CHECKS", () => {
    expect(Object.keys(PROBLEMS)).toEqual([...CHECKS]);
    for (const check of CHECKS) {
      expect(PROBLEMS[check].meaning, check).toMatch(/\S/);
      expect(PROBLEMS[check].fix, check).toMatch(/\S/);
    }
  });
});

describe("checkPlan patterns", () => {
  const repo = (path: string) =>
    path === "src/report.ts" ? { bytes: 4000, lines: 120 } : undefined;
  const problems = (patterns: Part["patterns"]) =>
    checkPlan([part("01", { patterns })], [], LIMITS, undefined, repo).problems.map(
      (problem) => problem.message,
    );

  it("accepts a code range of a file the project holds, a design-pattern rule and a new pattern", () => {
    expect(
      problems([
        { kind: "code", path: "src/report.ts", from: 10, to: 40 },
        { kind: "rule", id: "BDK-DP-3" },
        { kind: "new" },
      ]),
    ).toEqual([]);
  });

  it("reports a part without the section or without an item", () => {
    expect(problems(undefined)).toEqual(["has no ## Pattern section"]);
    expect(problems([])).toEqual(["has no item under ## Pattern"]);
  });

  it("reports an item in no form, a missing file, a range past the end and a backward range", () => {
    expect(
      problems([
        { kind: "invalid", text: "like the report" },
        { kind: "code", path: "src/gone.ts", from: 1, to: 5 },
        { kind: "code", path: "src/report.ts", from: 100, to: 130 },
        { kind: "code", path: "src/report.ts", from: 40, to: 10 },
      ]),
    ).toEqual([
      '## Pattern item "like the report" is none of `path:from-to` and a sentence, BDK-DP-<n>: <why>, New: <reason>',
      "pattern src/gone.ts:1-5 names a file the project does not hold",
      "pattern src/report.ts:100-130 ends past line 120, the end of the file",
      "pattern src/report.ts:40-10 is no line range: lines start at 1 and run forward",
    ]);
  });
});

describe("checkPlan verify groups", () => {
  const repo = (path: string) =>
    path.startsWith("src/") ? { bytes: 40000, lines: 1000 } : undefined;

  it("cuts the parts in wave order within max-context-tokens, the issue counted once per group", () => {
    const { verifyGroups } = checkPlan(
      [
        part("01", { files: ["src/01.ts"] }),
        part("02", { dependsOn: ["01"], files: ["src/02.ts", "test/02.test.ts"] }),
        part("03", { files: ["src/03.ts"] }),
        part("04", { dependsOn: ["02"], files: ["src/04.ts"] }),
      ],
      [],
      { ...LIMITS, maxContextTokens: 25000 },
      { path: "issue.md", names: undefined, acs: [], bytes: 4000 },
      repo,
    );
    // Each part: (1000 + 40000) / 4 = 10250 tokens; the issue 1000.
    expect(verifyGroups).toEqual([
      { group: 1, parts: ["01", "03"], tokens: 21500 },
      { group: 2, parts: ["02", "04"], tokens: 21500 },
    ]);
  });

  it("gives a part above the limit a group of its own", () => {
    const { verifyGroups } = checkPlan(
      [part("01", { files: ["src/01.ts"] }), part("02", { files: ["src/02.ts"] })],
      [],
      { ...LIMITS, maxContextTokens: 5000 },
      undefined,
      repo,
    );
    expect(verifyGroups.map((group) => group.parts)).toEqual([["01"], ["02"]]);
  });
});
