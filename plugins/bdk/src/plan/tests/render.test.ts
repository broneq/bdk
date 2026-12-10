import { describe, expect, it } from "vitest";

import { renderCheck } from "../render/check.ts";
import type { CheckResult } from "../schema/check.ts";

// The text of `bdk plan check` (`docs/bdk/concepts/stages.md`).

const LIMITS = { maxTasks: 5, maxFiles: 10, maxBytes: 8192, maxContextTokens: 120000 };

describe("renderCheck", () => {
  it("prints summary, waves, aligned parts and problems", () => {
    const result: CheckResult = {
      ok: false,
      limits: LIMITS,
      issue: null,
      parts: [
        {
          id: "01",
          dependsOn: [],
          tasks: 4,
          files: 9,
          bytes: 5120,
          wave: 1,
        },
        {
          id: "02",
          dependsOn: ["01"],
          tasks: 6,
          files: 3,
          bytes: 900,
          wave: 2,
        },
        {
          id: "03",
          dependsOn: ["01", "02"],
          tasks: 2,
          files: 12,
          bytes: 1300,
          wave: null,
        },
      ],
      waves: [
        { wave: 1, parts: ["01"] },
        { wave: 2, parts: ["02"] },
      ],
      verifyGroups: [
        { group: 1, parts: ["01", "02"], tokens: 90000 },
        { group: 2, parts: ["03"], tokens: 40000 },
      ],
      problems: [
        {
          check: "frontmatter",
          parts: ["03"],
          message: "files is empty",
        },
        { check: "max-tasks", parts: ["02"], message: "6 tasks, above plan.part.max-tasks 5" },
      ],
    };
    expect(renderCheck(result)).toBe(
      [
        "plan: 3 parts, 2 waves, 2 problems",
        "waves:",
        "  1: 01",
        "  2: 02",
        "parts:",
        "  01  tasks 4/5  files 9/10   bytes 5120/8192  wave 1  depends-on -",
        "  02  tasks 6/5  files 3/10   bytes 900/8192   wave 2  depends-on 01",
        "  03  tasks 2/5  files 12/10  bytes 1300/8192  wave -  depends-on 01,02",
        "verify-groups: max-context-tokens 120000",
        "  1: 01 02 (~90000 tokens)",
        "  2: 03 (~40000 tokens)",
        "problems:",
        "  frontmatter 03: files is empty",
        "  max-tasks 02: 6 tasks, above plan.part.max-tasks 5",
        "",
      ].join("\n"),
    );
  });

  it("says ok without problems and uses the singular", () => {
    expect(
      renderCheck({
        ok: true,
        limits: LIMITS,
        issue: null,
        parts: [
          {
            id: "01",
            dependsOn: [],
            tasks: 1,
            files: 1,
            bytes: 10,
            wave: 1,
          },
        ],
        waves: [{ wave: 1, parts: ["01"] }],
        verifyGroups: [{ group: 1, parts: ["01"], tokens: 3 }],
        problems: [],
      }),
    ).toBe(
      "plan: 1 part, 1 wave, ok\nwaves:\n  1: 01\nparts:\n  01  tasks 1/5  files 1/10  bytes 10/8192  wave 1  depends-on -\nverify-groups: max-context-tokens 120000\n  1: 01 (~3 tokens)\n",
    );
  });

  it("prints an empty plan and a problem without parts", () => {
    expect(
      renderCheck({
        ok: false,
        limits: LIMITS,
        issue: null,
        parts: [],
        waves: [],
        verifyGroups: [],
        problems: [
          { check: "no-parts", parts: [], message: "the directory holds no part file NN.md" },
        ],
      }),
    ).toBe(
      "plan: 0 parts, 0 waves, 1 problem\nwaves: none\nparts: none\nproblems:\n  no-parts: the directory holds no part file NN.md\n",
    );
  });

  it("names the AC count of an issue without scenarios", () => {
    const text = renderCheck({
      ok: true,
      limits: LIMITS,
      issue: { path: "i.md", scenarios: [], acs: ["AC-1", "AC-2"] },
      parts: [],
      waves: [],
      verifyGroups: [],
      problems: [],
    });
    expect(text).toContain("issue: i.md, no scenario, 2 acceptance criteria\n");
  });

  it("names the issue and its scenario count after the summary", () => {
    expect(
      renderCheck({
        ok: false,
        limits: LIMITS,
        issue: {
          path: ".bdk/runs/x/issue.md",
          scenarios: ["Count flag", "Empty ledger"],
          acs: ["AC-1"],
        },
        parts: [],
        waves: [],
        verifyGroups: [],
        problems: [
          {
            check: "scenario-coverage",
            parts: [],
            message: 'scenario "Count flag" of .bdk/runs/x/issue.md is named by no part',
          },
        ],
      }),
    ).toBe(
      [
        "plan: 0 parts, 0 waves, 1 problem",
        "issue: .bdk/runs/x/issue.md, 2 scenarios",
        "waves: none",
        "parts: none",
        "problems:",
        '  scenario-coverage: scenario "Count flag" of .bdk/runs/x/issue.md is named by no part',
        "",
      ].join("\n"),
    );
  });
});
