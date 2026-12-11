import { describe, expect, it } from "vitest";

import type { CliError } from "../../shared/cli/index.ts";
import { htmlCommand } from "../commands/html.ts";
import { renderHtml } from "../render/html.ts";
import type { HtmlResult } from "../schema/html.ts";
import { memory, part, ROOT } from "./memory.ts";

// `bdk report html` as the frame calls it, and its text (#551).

const RUN = `${ROOT}/.bdk/runs/add-export`;

describe("bdk report html", () => {
  const files = memory({
    [`${RUN}/issue.md`]: "## Proposal\n\n### Acceptance\n\n- AC-1: Export.\n",
    [`${RUN}/plan/parts/01.md`]: part("01", { files: ["src/a.js"], owns: ["AC-1: Export."] }),
  });
  const command = htmlCommand({ files, cwd: ROOT });

  it("takes the plan stage by default and prints the page first", async () => {
    const result = await command.run({ args: { change: "add-export" }, flags: {} });
    expect(result.text.split("\n")[0]).toBe("page: .bdk/runs/add-export/plan/summary.html");
    expect(result.text).toContain("coverage: 1 of 1 acceptance criteria owned by one part");
    expect(result.text).toContain("verification: none yet");
    expect(result.text).toContain("published: no");
  });

  it("refuses a stage without a page", () => {
    expect(() =>
      command.run({ args: { change: "add-export" }, flags: { stage: "review" } }),
    ).toThrow(expect.objectContaining({ code: "usage/invalid-argument" }) as CliError);
  });
});

describe("renderHtml", () => {
  const base: HtmlResult = {
    change: "x",
    stage: "plan",
    path: ".bdk/runs/x/plan/summary.html",
    parts: 2,
    waves: 1,
    unplaced: ["02"],
    files: { new: 1, changed: 0, deleted: 0 },
    coverage: { kind: "scenario", owned: 1, total: 2 },
    verification: {
      report: ".bdk/runs/x/plan/verify-1.md",
      verdict: null,
      blocking: 1,
      nonBlocking: 0,
    },
    published: "https://github.com/a/b/issues/1#issuecomment-1",
  };

  it("names the parts without a wave, the scenarios and a report without a verdict", () => {
    const text = renderHtml(base);
    expect(text).toContain("plan: 2 parts, 1 waves, no wave for 02");
    expect(text).toContain("coverage: 1 of 2 scenarios owned by one part");
    expect(text).toContain(
      "verification: no verdict (.bdk/runs/x/plan/verify-1.md), 1 blocking, 0 non-blocking",
    );
    expect(text).toContain("published: https://github.com/a/b/issues/1#issuecomment-1");
  });

  it("leaves out the coverage line without one", () => {
    expect(renderHtml({ ...base, coverage: null })).not.toContain("coverage:");
  });
});
