import { describe, expect, it } from "vitest";

import type { CliError } from "../../shared/cli/index.ts";
import { htmlCommand } from "../commands/html.ts";
import { renderHtml } from "../render/html.ts";
import type { DesignResult, PlanResult, ReviewResult } from "../schema/html.ts";
import { memory, part, ROOT } from "./memory.ts";

// `bdk report html` as the frame calls it, and its text (#551, #562).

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
      command.run({ args: { change: "add-export" }, flags: { stage: "close" } }),
    ).toThrow(expect.objectContaining({ code: "usage/invalid-argument" }) as CliError);
  });

  it("names the missing review rounds of the review stage", () => {
    expect(() =>
      command.run({ args: { change: "add-export" }, flags: { stage: "review" } }),
    ).toThrow(expect.objectContaining({ code: "env/no-review" }) as CliError);
  });

  it("names the missing design of the design stage", () => {
    expect(() =>
      command.run({ args: { change: "add-export" }, flags: { stage: "design" } }),
    ).toThrow(expect.objectContaining({ code: "env/no-design" }) as CliError);
  });
});

describe("renderHtml", () => {
  const base: PlanResult = {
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

describe("renderHtml of the design and review pages", () => {
  const design: DesignResult = {
    change: "x",
    stage: "design",
    path: ".bdk/runs/x/design/summary.html",
    criteria: 1,
    scenarios: 3,
    decisions: 2,
    adrs: 1,
    split: 2,
    withoutUser: 1,
    needsUser: ["SL-2"],
    verification: null,
    published: null,
  };

  it("counts the design and names what waits for the user", () => {
    const text = renderHtml(design);
    expect(text.split("\n")[0]).toBe("page: .bdk/runs/x/design/summary.html");
    expect(text).toContain(
      "design: 1 acceptance criterion, 3 scenarios, 2 key decisions, 1 ADR proposed, split into 2 sub-issues",
    );
    expect(text).toContain("decided without the user: 1");
    expect(text).toContain("waits for the user: SL-2");
    expect(text).toContain("verification: none yet");
    expect(renderHtml({ ...design, split: null, needsUser: [] })).not.toMatch(/split|waits/);
  });

  const review: ReviewResult = {
    change: "x",
    stage: "review",
    path: ".bdk/runs/x/review/summary.html",
    rounds: 2,
    last: {
      round: 2,
      findings: 1,
      levels: { blocker: 0, "should-fix": 0, "nice-to-have": 1, "not-a-problem": 0, unleveled: 0 },
      open: 0,
      spec: "pass",
    },
    e2e: { round: 1, verdict: "PASS" },
    deferred: 1,
    result: "done",
    stops: [],
  };

  it("states the last round, the E2E verdict and whether close can run", () => {
    const text = renderHtml(review);
    expect(text).toContain("review: 2 rounds, 1 deferred");
    expect(text).toContain(
      "round 2: 1 finding (0 blocker, 0 should-fix, 1 nice-to-have, 0 not-a-problem), 0 open, spec conformance pass",
    );
    expect(text).toContain("e2e: PASS (round 1)");
    expect(text).toContain("close: ready");
    const blocked = renderHtml({
      ...review,
      last: null,
      e2e: null,
      result: null,
      stops: ["review/result.md says blocked"],
    });
    expect(blocked).toContain("e2e: none");
    expect(blocked).toContain("close: not ready: review/result.md says blocked");
  });
});
