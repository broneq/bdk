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
    expect(result.verification).toBeNull();
    expect(result.published).toBeNull();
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
