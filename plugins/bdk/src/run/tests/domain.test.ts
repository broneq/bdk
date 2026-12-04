import { describe, expect, it } from "vitest";

import { approves, derive, mergeParts, passes, sections } from "../domain/status.ts";
import type { ChangeSnapshot, Part } from "../domain/status.ts";

// The pure rules of `bdk run status` (`docs/bdk/concepts/run-state.md`): the verdict line, the parts
// and every row of the resume table on hand-built snapshots.

const done = (id: string): Part => ({ id, status: "done", attempts: 1, reason: null });

/** A Change at the end of its life: every row passes, the stage is `done`. */
const finished: ChangeSnapshot = {
  issue: { proposal: true, scenarios: true, decisions: true },
  gateApproved: true,
  split: false,
  planParts: 2,
  designVerify: { name: "verify-2.md", pass: true },
  planVerify: { name: "verify-1.md", pass: true },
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

describe("passes", () => {
  it.each([
    ["Verdict: PASS", true],
    ["# Report\n\n**Verdict:** PASS\n", true],
    ["## Verdict: pass", true],
    ["verdict:   **PASS**", true],
    ["Verdict: FAIL", false],
    ["Verdict: FAIL\nVerdict: PASS", false],
    ["All good, PASS", false],
    ["", false],
  ])("%j passes: %s", (text, expected) => {
    expect(passes(text)).toBe(expected);
  });
});

describe("approves", () => {
  it.each([
    ["Gate: approved\nBy: user\n", true],
    ["**Gate:** approved", true],
    ["By: user\ngate: Approved", true],
    ["Gate: pending", false],
    ["", false],
  ])("%j approves: %s", (text, expected) => {
    expect(approves(text)).toBe(expected);
  });
});

describe("sections", () => {
  it("lists the level-2 headings outside code fences, lower case", () => {
    const text =
      "## Proposal\n\n### Intent\n```\n## Key decisions\n```\n## Acceptance scenarios ##\n";
    expect([...sections(text)]).toEqual(["proposal", "acceptance scenarios"]);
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
      stage: "propose",
      step: null,
      row: 1,
      round: null,
      reason: "no issue.md",
    });
  });

  it("row 1: issue.md without a proposal", () => {
    expect(
      at({ issue: { proposal: false, scenarios: false, decisions: false }, gateApproved: false }),
    ).toMatchObject({ stage: "propose", row: 1, reason: "issue.md has no ## Proposal" });
  });

  it.each([
    [
      { proposal: true, scenarios: false, decisions: false },
      "issue.md has no ## Acceptance scenarios",
    ],
    [{ proposal: true, scenarios: true, decisions: false }, "issue.md has no ## Key decisions"],
  ])("row 2: the design is not in issue.md (%j)", (issue, reason) => {
    expect(at({ issue, gateApproved: false })).toMatchObject({ stage: "design", row: 2, reason });
  });

  it("row 2: no design verify report", () => {
    expect(at({ designVerify: undefined, gateApproved: false })).toMatchObject({
      stage: "design",
      row: 2,
      reason: "no design/verify-N.md",
    });
  });

  it("row 2: the last design verify report does not pass", () => {
    expect(at({ designVerify: { name: "verify-2.md", pass: false }, gateApproved: false })).toEqual(
      {
        stage: "design",
        step: null,
        row: 2,
        round: null,
        reason: "design/verify-2.md does not pass",
      },
    );
  });

  it("row 2: a passing design whose gate is not approved", () => {
    expect(at({ gateApproved: false })).toMatchObject({
      stage: "design",
      row: 2,
      reason: "no gate file approves the design",
    });
  });

  it("row 2: an approved gate passes without a verify report, as a sub-issue's does", () => {
    expect(at({ designVerify: undefined })).toMatchObject({ stage: "done" });
  });

  it("done: a Change split into sub-issues at its gate", () => {
    expect(at({ split: true, planParts: 0, planVerify: undefined })).toEqual({
      stage: "done",
      step: null,
      row: null,
      round: null,
      reason: "split into sub-issues",
    });
  });

  it("row 3: no plan part", () => {
    expect(at({ planParts: 0 })).toMatchObject({
      stage: "plan",
      row: 3,
      reason: "no plan part in plan/parts/",
    });
  });

  it("row 3: no plan verify report", () => {
    expect(at({ planVerify: undefined })).toMatchObject({ stage: "plan", row: 3 });
  });

  it("row 3: the last plan verify report does not pass", () => {
    expect(at({ planVerify: { name: "verify-3.md", pass: false } })).toMatchObject({
      stage: "plan",
      row: 3,
      reason: "plan/verify-3.md does not pass",
    });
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
    });
  });

  it("row 7: blockers without a decision in the last round", () => {
    expect(at({ lastRound: { blockers: 2, fixes: 1 } })).toEqual({
      stage: "auto-review",
      step: "triage",
      row: 7,
      round: 2,
      reason: "review/round-2: 2 blockers without a decision",
    });
  });

  it("row 8: fix decisions in the last round", () => {
    expect(at({ lastRound: { blockers: 0, fixes: 1 } })).toEqual({
      stage: "auto-review",
      step: "fix",
      row: 8,
      round: 2,
      reason: "review/round-2: 1 finding to fix",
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
