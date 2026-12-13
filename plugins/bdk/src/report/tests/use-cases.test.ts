import { describe, expect, it } from "vitest";

import type { CliError } from "../../shared/cli/index.ts";
import { htmlResult } from "../schema/html.ts";
import { html } from "../use-cases/html.ts";
import { memory, part, ROOT } from "./memory.ts";

// `bdk report html` over an in-memory project (#551).

const RUN = `${ROOT}/.bdk/runs/add-export`;

const ISSUE = [
  "## Proposal",
  "",
  "### Acceptance",
  "",
  "- AC-1: Export a month.",
  "",
  "## Acceptance scenarios",
  "",
  "### Export a month",
  "",
  "### Export nothing",
  "",
].join("\n");

function project(extra: Record<string, string> = {}): Record<string, string> {
  return {
    [`${ROOT}/src/book.js`]: "export {};\n",
    [`${RUN}/issue.md`]: ISSUE,
    [`${RUN}/issue.json`]: JSON.stringify({
      title: "CSV export",
      ref: "acme/app#7",
      url: "https://github.com/acme/app/issues/7",
    }),
    [`${RUN}/plan/parts/01.md`]: part("01", {
      files: ["src/book.js", "src/export.js"],
      owns: ["Scenario: Export a month"],
      title: "Export",
    }),
    [`${RUN}/plan/parts/02.md`]: part("02", {
      dependsOn: ["01"],
      files: ["src/cli.js", "src/legacy.js"],
      owns: ["Scenario: Export nothing"],
      tasks: ["1. Delete `src/legacy.js`: nothing calls it", "2. Wire the command"],
    }),
    ...extra,
  };
}

describe("html", () => {
  it("writes plan/summary.html and returns the facts of its first screen", () => {
    const files = memory(
      project({
        [`${RUN}/plan/verify-1.md`]: "---\nverdict: fail\n---\n\n## Must address\n- M1 x\n",
        [`${RUN}/plan/verify-2.md`]:
          "---\nverdict: pass\n---\n\n## Must address\n- None.\n\n## Should consider\n- S1 y\n",
        [`${RUN}/plan/published.md`]:
          '---\ncomment: "https://github.com/acme/app/issues/7#issuecomment-9"\n---\n',
      }),
    );
    const result = html({ files, cwd: ROOT }, "add-export");
    expect(htmlResult.parse(result)).toEqual({
      change: "add-export",
      stage: "plan",
      path: ".bdk/runs/add-export/plan/summary.html",
      parts: 2,
      waves: 2,
      unplaced: [],
      files: { new: 2, changed: 1, deleted: 1 },
      coverage: { kind: "scenario", owned: 2, total: 2 },
      verification: {
        report: ".bdk/runs/add-export/plan/verify-2.md",
        verdict: "pass",
        blocking: 0,
        nonBlocking: 1,
      },
      published: "https://github.com/acme/app/issues/7#issuecomment-9",
    });
    const page = files.written.get(`${RUN}/plan/summary.html`) ?? "";
    expect(page).toContain("<h1>Plan: CSV export</h1>");
    expect(page).toContain("Ready: <code>/bdk:execute add-export</code>");
    expect([...files.written.keys()]).toEqual([`${RUN}/plan/summary.html`]);
  });

  it("renders a plan that was never verified", () => {
    const files = memory(project());
    const result = html({ files, cwd: ROOT }, "add-export");
    expect(result).toMatchObject({ stage: "plan", verification: null, published: null });
    expect(files.written.get(`${RUN}/plan/summary.html`)).toContain("Not ready: not verified yet");
  });

  it.each([
    ["Nope", "usage/invalid-argument"],
    ["gone", "env/no-change"],
  ])("refuses the change %s with %s", (change, code) => {
    expect(() => html({ files: memory(project()), cwd: ROOT }, change)).toThrow(
      expect.objectContaining({ code }) as CliError,
    );
  });

  it("names the missing issue and the missing plan", () => {
    const noIssue = Object.fromEntries(
      Object.entries(project()).filter(([path]) => path !== `${RUN}/issue.md`),
    );
    expect(() => html({ files: memory(noIssue), cwd: ROOT }, "add-export")).toThrow(
      expect.objectContaining({ code: "env/issue-missing" }) as CliError,
    );
    const noPlan = { [`${RUN}/issue.md`]: ISSUE };
    expect(() => html({ files: memory(noPlan), cwd: ROOT }, "add-export")).toThrow(
      expect.objectContaining({ code: "env/no-plan" }) as CliError,
    );
  });
});

const DESIGNED = [
  "## Proposal",
  "",
  "### Intent",
  "",
  "> Export the book",
  "",
  "### Acceptance",
  "",
  "- AC-1: Export a month.",
  "- ~~AC-2: Export fast.~~",
  "- AC-3: Export as CSV.",
  "",
  "## Acceptance scenarios",
  "",
  "### Export a month",
  "- WHEN `app export 2026-01` runs",
  "- THEN it prints the month as CSV",
  "",
  "## Key decisions",
  "",
  "### D1: Export in `src/export.js`",
  "",
  "One module.",
  "Decided without the user: the plan needs one place.",
  "",
  "### Risks",
  "- [a large book] -> stream it",
  "",
  "### Living documentation",
  "- ADR: ADR-0012 Stream exports (proposed, docs/adr/0012-stream.md), from D1",
  "- Glossary: add **Export**",
  "",
].join("\n");

describe("html --stage design", () => {
  it("writes design/summary.html and returns the facts of its first screen", () => {
    const files = memory({
      [`${RUN}/issue.md`]: DESIGNED,
      [`${RUN}/scope-log.md`]:
        "# Scope log\n\n## SL-1\n- AC: AC-2\n- By: needs-user\n\n## SL-2\n- AC: AC-3\n- By: needs-user\n\n## SL-3\n- Answers: SL-1\n- By: user\n",
      [`${RUN}/design/verify-1.md`]: "---\nverdict: pass\n---\n\n## Must address\n- None.\n",
      [`${RUN}/design/published.md`]: '---\ncomment: "https://x/1#c"\n---\n',
      [`${RUN}/design/split.json`]: JSON.stringify({
        "sub-issues": [
          { key: "core", title: "Core", design: "none" },
          { key: "cli", title: "CLI", design: "full", "blocked-by": ["core"] },
        ],
      }),
    });
    const result = html({ files, cwd: ROOT }, "add-export", "design");
    expect(htmlResult.parse(result)).toEqual({
      change: "add-export",
      stage: "design",
      path: ".bdk/runs/add-export/design/summary.html",
      criteria: 2,
      scenarios: 1,
      decisions: 1,
      adrs: 1,
      split: 2,
      withoutUser: 1,
      needsUser: ["SL-2"],
      verification: {
        report: ".bdk/runs/add-export/design/verify-1.md",
        verdict: "pass",
        blocking: 0,
        nonBlocking: 0,
      },
      published: "https://x/1#c",
    });
    const page = files.written.get(`${RUN}/design/summary.html`) ?? "";
    expect(page).toContain("<h1>Design: add-export</h1>");
    expect(page).toContain("Not ready: SL-2 in <code>scope-log.md</code> waits for the user");
    expect(page).toContain(
      "<td><code>cli</code></td><td>CLI</td><td>full</td><td><code>core</code></td>",
    );
    expect([...files.written.keys()]).toEqual([`${RUN}/design/summary.html`]);
  });

  it("refuses an issue without a design", () => {
    const files = memory({ [`${RUN}/issue.md`]: ISSUE.split("## Acceptance scenarios")[0] ?? "" });
    expect(() => html({ files, cwd: ROOT }, "add-export", "design")).toThrow(
      expect.objectContaining({ code: "env/no-design" }) as CliError,
    );
  });
});

const finding = (id: string, level: string, decision?: string): string =>
  [
    JSON.stringify({
      type: "finding",
      id,
      source: "review-group",
      summary: `Finding ${id}`,
      file: "src/a.js",
      line: 3,
    }),
    JSON.stringify({ type: "level", id, level, reason: "r" }),
    ...(decision === undefined
      ? []
      : [JSON.stringify({ type: "decision", id, decision, reason: "r" })]),
  ].join("\n");

describe("html --stage review", () => {
  const rounds = {
    [`${RUN}/issue.md`]: ISSUE,
    [`${RUN}/review/round-1/findings.jsonl`]: `${[finding("f-000000000001", "blocker", "fix"), finding("f-000000000002", "nice-to-have", "defer")].join("\n")}\n`,
    [`${RUN}/review/round-1/review.md`]: "# Review round report\n",
    [`${RUN}/review/round-1/round.md`]:
      "Round: 1\n\n## Checks\n- checks/round-1.json: pass\n\n## Spec conformance\n- round-1/spec-conformance.md: verdict: pass\n\n## E2E\n- round-1/e2e/verdict.md: Verdict: PASS\n\n## Gaps\n- None.\n",
    [`${RUN}/review/round-1/e2e/verdict.md`]: "Verdict: PASS\n\n## see\n",
    [`${RUN}/review/round-1/fixes/result.md`]: "Status: done\n",
    [`${RUN}/review/round-2/findings.jsonl`]: "",
    [`${RUN}/review/round-2/review.md`]: "# Review round report\n",
    [`${RUN}/review/round-2/round.md`]:
      "Round: 2\n\n## Spec conformance\n- round-2/spec-conformance.md: verdict: pass\n\n## E2E\n- not re-run: the fix scope holds only test files (1); carried over round-1/e2e/verdict.md: Verdict: PASS\n",
  };

  it("writes review/summary.html and says ready to close after a done review", () => {
    const files = memory({
      ...rounds,
      [`${RUN}/review/result.md`]: "Status: done\n\n## Blockers\n- None.\n",
    });
    const result = html({ files, cwd: ROOT }, "add-export", "review");
    expect(htmlResult.parse(result)).toEqual({
      change: "add-export",
      stage: "review",
      path: ".bdk/runs/add-export/review/summary.html",
      rounds: 2,
      last: {
        round: 2,
        findings: 0,
        levels: {
          blocker: 0,
          "should-fix": 0,
          "nice-to-have": 0,
          "not-a-problem": 0,
          unleveled: 0,
        },
        open: 0,
        spec: "pass",
      },
      e2e: { round: 2, verdict: "PASS" },
      deferred: 1,
      result: "done",
      stops: [],
    });
    const page = files.written.get(`${RUN}/review/summary.html`) ?? "";
    expect(page).toContain("Ready: <code>/bdk:close add-export</code>");
    expect(page).toContain(
      "f-000000000002 <code>src/a.js:3</code> Finding f-000000000002 - nice-to-have, round 1",
    );
    expect([...files.written.keys()]).toEqual([`${RUN}/review/summary.html`]);
  });

  it("names what stops the close: findings to decide and fix, a failed E2E", () => {
    const files = memory({
      [`${RUN}/issue.md`]: ISSUE,
      [`${RUN}/review/round-1/findings.jsonl`]: `${finding("f-000000000001", "blocker", "fix")}\n${finding("f-000000000003", "should-fix")}\n`,
      [`${RUN}/review/round-1/review.md`]: "# Review round report\n",
      [`${RUN}/review/round-1/e2e/verdict.md`]: "Verdict: FAIL\n",
    });
    const result = html({ files, cwd: ROOT }, "add-export", "review");
    expect(result).toMatchObject({
      stage: "review",
      e2e: { round: 1, verdict: "FAIL" },
      stops: [
        "1 finding of round 1 without a decision",
        "1 finding of round 1 to fix",
        "E2E says FAIL",
      ],
    });
  });

  it("refuses a Change without a review round", () => {
    expect(() =>
      html({ files: memory({ [`${RUN}/issue.md`]: ISSUE }), cwd: ROOT }, "add-export", "review"),
    ).toThrow(expect.objectContaining({ code: "env/no-review" }) as CliError);
  });
});
