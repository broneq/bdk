import { describe, expect, it } from "vitest";

import { derive, hasAcceptance, mergeParts, sections } from "../domain/status.ts";
import type { ChangeSnapshot, Part } from "../domain/status.ts";

// The pure rules of `bdk run status` (`docs/bdk/concepts/run-state.md`): the issue sections, the parts
// and every row of the resume table on hand-built snapshots.

const done = (id: string): Part => ({ id, status: "done", attempts: 1, reason: null });

/** A Change at the end of its life: every row passes, the stage is `done`. */
const finished: ChangeSnapshot = {
  issue: { proposal: true, acceptance: true, scenarios: true, decisions: true },
  designPublished: { file: "design/published.md", stale: null },
  planPublished: { file: "plan/published.md", stale: null },
  split: false,
  planParts: 2,
  designVerify: { name: "verify-2.md", pass: true, stale: null },
  planVerify: { name: "verify-1.md", pass: true, stale: null },
  parts: [done("01"), done("02")],
  waves: [{ n: 1, status: "done" }],
  rounds: [
    { n: 1, report: true },
    { n: 2, report: true },
  ],
  lastRound: { blockers: 0, fixes: 0 },
  specConformance: true,
  pr: true,
};

function at(change: Partial<ChangeSnapshot>): ReturnType<typeof derive> {
  return derive({ ...finished, ...change });
}

describe("sections", () => {
  it("lists the level-2 headings outside code fences, lower case", () => {
    const text =
      "## Proposal\n\n### Intent\n```\n## Key decisions\n```\n## Acceptance scenarios ##\n";
    expect([...sections(text)]).toEqual(["proposal", "acceptance scenarios"]);
  });
});

describe("hasAcceptance", () => {
  it.each([
    ["## Proposal\n\n### Acceptance\n\n- AC-1: Export works.\n", true],
    ["## Proposal\n\n### Acceptance\n\n- ~~AC-1: Export works.~~ dropped (SL-1)\n", false],
    ["## Proposal\n\n### Acceptance\n\nNone.\n", false],
    ["## Proposal\n\n### Intent\n\n- AC-1: quoted elsewhere\n", false],
    ["## Notes\n\n### Acceptance\n\n- AC-1: outside the proposal\n", false],
    ["## Proposal\n\n### Acceptance\n\n```\n- AC-1: in a code block\n```\n", false],
  ])("reads %j as %s", (text, expected) => {
    expect(hasAcceptance(text)).toBe(expected);
  });
});

describe("mergeParts", () => {
  it("joins plan parts and part states in id order, pending by default", () => {
    expect(
      mergeParts(["02", "01"], [{ id: "03", status: "blocked", attempts: 2, reason: "flaky" }]),
    ).toEqual([
      { id: "01", status: "pending", attempts: 0, reason: null },
      { id: "02", status: "pending", attempts: 0, reason: null },
      { id: "03", status: "blocked", attempts: 2, reason: "flaky" },
    ]);
  });
});

describe("derive: the resume table", () => {
  it("row 1: no issue.md", () => {
    expect(at({ issue: undefined })).toEqual({
      stage: "intake",
      step: null,
      row: 1,
      round: null,
      reason: "no issue.md",
      stale: [],
    });
  });

  it("row 1: issue.md without a proposal", () => {
    expect(
      at({
        issue: { proposal: false, acceptance: false, scenarios: false, decisions: false },
        designPublished: undefined,
      }),
    ).toMatchObject({ stage: "intake", row: 1, reason: "issue.md has no ## Proposal" });
  });

  it("row 2: a design with scenarios and no key decisions is not finished", () => {
    expect(
      at({
        issue: { proposal: true, acceptance: true, scenarios: true, decisions: false },
        designPublished: undefined,
      }),
    ).toMatchObject({ stage: "design", row: 2, reason: "issue.md has no ## Key decisions" });
  });

  it("row 2: key decisions without scenarios are a design: its parts own the AC", () => {
    expect(
      at({
        issue: { proposal: true, acceptance: true, scenarios: false, decisions: true },
        designPublished: undefined,
        designVerify: undefined,
      }),
    ).toMatchObject({ stage: "design", row: 2, reason: "no design/verify-N.md" });
  });

  it("row 2: an issue without acceptance criteria and without a design goes to the design (ADR-0040)", () => {
    expect(
      at({
        issue: { proposal: true, acceptance: false, scenarios: false, decisions: false },
        designPublished: undefined,
        designVerify: undefined,
      }),
    ).toMatchObject({
      stage: "design",
      row: 2,
      reason: "issue.md has no acceptance criteria (AC-<n>)",
    });
  });

  describe("a Change without a design (ADR-0038)", () => {
    const bare: Partial<ChangeSnapshot> = {
      issue: { proposal: true, acceptance: true, scenarios: false, decisions: false },
      designPublished: undefined,
      designVerify: undefined,
      planPublished: undefined,
    };

    it("goes straight to the plan, without a design", () => {
      expect(at({ ...bare, planParts: 0, planVerify: undefined, parts: [] })).toMatchObject({
        stage: "plan",
        row: 3,
        reason: "no plan part in plan/parts/",
      });
    });

    it("a passing plan that is not published stays at the plan (ADR-0041)", () => {
      expect(at({ ...bare, parts: [], rounds: [] })).toMatchObject({
        stage: "plan",
        reason: "the plan is not published",
      });
    });

    it("goes from a published plan to execute", () => {
      const published: Partial<ChangeSnapshot> = {
        ...bare,
        planPublished: { file: "plan/published.md", stale: null },
      };
      expect(at({ ...published, parts: [], waves: [], rounds: [] })).toMatchObject({
        stage: "auto-review",
      });
      const pending: Part = { id: "02", status: "pending", attempts: 0, reason: null };
      expect(at({ ...published, parts: [done("01"), pending] })).toMatchObject({
        stage: "execute",
      });
    });

    it("a stale plan report sends it back to the plan", () => {
      expect(
        at({
          ...bare,
          planVerify: { name: "verify-1.md", pass: true, stale: "issue.md changed" },
          parts: [],
          rounds: [],
        }),
      ).toMatchObject({ stage: "plan", reason: "plan/verify-1.md is stale: issue.md changed" });
    });
  });

  it("row 2: no design verify report", () => {
    expect(at({ designVerify: undefined, designPublished: undefined })).toMatchObject({
      stage: "design",
      row: 2,
      reason: "no design/verify-N.md",
    });
  });

  it("row 2: the last design verify report does not pass", () => {
    expect(
      at({
        designVerify: { name: "verify-2.md", pass: false, stale: null },
        designPublished: undefined,
      }),
    ).toEqual({
      stage: "design",
      step: null,
      row: 2,
      round: null,
      reason: "design/verify-2.md does not pass",
      stale: [],
    });
  });

  it("row 2: a passing design that is not published (ADR-0041)", () => {
    expect(at({ designPublished: undefined })).toMatchObject({
      stage: "design",
      row: 2,
      reason: "the design is not published",
    });
  });

  it("row 2: a published design passes without a verify report, as a rebuilt run's does", () => {
    expect(at({ designVerify: undefined })).toMatchObject({ stage: "done" });
  });

  it("done: a Change split into sub-issues at the end of its design", () => {
    expect(
      at({ split: true, planParts: 0, planVerify: undefined, planPublished: undefined }),
    ).toEqual({
      stage: "done",
      step: null,
      row: null,
      round: null,
      reason: "split into sub-issues",
      stale: [],
    });
  });

  it("row 3: no plan part", () => {
    expect(at({ planParts: 0, planPublished: undefined })).toMatchObject({
      stage: "plan",
      row: 3,
      reason: "no plan part in plan/parts/",
    });
  });

  it("row 3: no plan verify report", () => {
    expect(at({ planVerify: undefined, planPublished: undefined })).toMatchObject({
      stage: "plan",
      row: 3,
    });
  });

  it("row 3: the last plan verify report does not pass", () => {
    expect(
      at({
        planVerify: { name: "verify-3.md", pass: false, stale: null },
        planPublished: undefined,
      }),
    ).toMatchObject({
      stage: "plan",
      row: 3,
      reason: "plan/verify-3.md does not pass",
    });
  });

  it("row 3: a passing plan that is not published", () => {
    expect(at({ planPublished: undefined })).toMatchObject({
      stage: "plan",
      row: 3,
      reason: "the plan is not published",
    });
  });

  it("row 3: a published plan passes without a verify report, as a rebuilt run's does", () => {
    expect(at({ planVerify: undefined })).toMatchObject({ stage: "done" });
  });

  it("row 4: a part not done", () => {
    expect(
      at({ parts: [done("01"), { id: "02", status: "blocked", attempts: 2, reason: null }] }),
    ).toEqual({
      stage: "execute",
      step: null,
      row: 4,
      round: null,
      reason: "1 of 2 parts not done, 1 blocked",
      stale: [],
    });
  });

  it("row 4: every part done and a wave whose check is not done", () => {
    expect(
      at({
        waves: [
          { n: 1, status: "done" },
          { n: 2, status: "pending" },
        ],
      }),
    ).toMatchObject({ stage: "execute", row: 4, reason: "wave 2 not done" });
    expect(at({ waves: [{ n: 1, status: "blocked" }] })).toMatchObject({
      row: 4,
      reason: "wave 1 blocked",
    });
  });

  it("row 5: no review round", () => {
    expect(at({ rounds: [] })).toEqual({
      stage: "auto-review",
      step: "first-round",
      row: 5,
      round: 1,
      reason: "no review round yet",
      stale: [],
    });
  });

  it("row 6: a round without review.md, the lowest one", () => {
    expect(
      at({
        rounds: [
          { n: 1, report: true },
          { n: 2, report: false },
          { n: 3, report: false },
        ],
      }),
    ).toEqual({
      stage: "auto-review",
      step: "repeat-round",
      row: 6,
      round: 2,
      reason: "review/round-2/ has no review.md",
      stale: [],
    });
  });

  it("row 7: blockers without a decision in the last round", () => {
    expect(at({ lastRound: { blockers: 2, fixes: 1 } })).toEqual({
      stage: "auto-review",
      step: "triage",
      row: 7,
      round: 2,
      reason: "review/round-2: 2 blockers without a decision",
      stale: [],
    });
  });

  it("row 8: fix decisions in the last round", () => {
    expect(at({ lastRound: { blockers: 0, fixes: 1 } })).toEqual({
      stage: "auto-review",
      step: "fix",
      row: 8,
      round: 2,
      reason: "review/round-2: 1 finding to fix",
      stale: [],
    });
  });

  it("row 9: no spec-conformance report", () => {
    expect(at({ specConformance: undefined })).toMatchObject({
      stage: "close",
      step: "spec-conformance",
      row: 9,
      reason: "no close/spec-conformance.md",
    });
  });

  it("row 9: spec conformance does not pass", () => {
    expect(at({ specConformance: false })).toMatchObject({
      stage: "close",
      step: "spec-conformance",
      row: 9,
    });
  });

  it("row 9: no pull request", () => {
    expect(at({ pr: false })).toMatchObject({ stage: "close", step: "pr", row: 9 });
  });

  it("done: every row passes", () => {
    expect(at({})).toEqual({
      stage: "done",
      step: null,
      row: null,
      round: null,
      reason: "PR opened",
      stale: [],
    });
  });

  it("an earlier row wins over later ones", () => {
    expect(
      at({
        parts: [done("01"), { id: "02", status: "pending", attempts: 0, reason: null }],
        lastRound: { blockers: 3, fixes: 0 },
        specConformance: undefined,
      }),
    ).toMatchObject({ stage: "execute", row: 4 });
  });
});
