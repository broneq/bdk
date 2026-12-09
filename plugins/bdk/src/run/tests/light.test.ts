import { describe, expect, it } from "vitest";

import { run } from "../../shared/cli/index.ts";
import { hashText } from "../domain/inputs.ts";
import { runGroup } from "../index.ts";
import { statusResult } from "../schema/status.ts";
import type { StatusResult } from "../schema/status.ts";
import { fakeGit, memoryFiles, ROOT } from "./files.ts";

// A light design (ADR-0032, `docs/bdk/concepts/run-state.md`): `design/light.md` says
// `design: light`, so the Change goes from its scenarios to the plan without a design report, and
// one gate after the plan, recording the plan's input, approves both before execute.

type Tree = Record<string, string>;

const C = "v3-9-rename";
const DIR = `.bdk/runs/${C}`;

const PROPOSAL = "## Proposal\n\n### Acceptance\n- AC-1 x\n";
const ISSUE = `${PROPOSAL}\n## Acceptance scenarios\n\n### S\n- WHEN a\n- THEN b\n\n## Key decisions\n\nNone.\n`;
const PART = "---\nid: '01'\n---\n# Part 01\n";
const LIGHT = "---\ndesign: light\nby: user\n---\n\nNothing is open.\n";

function input(files: Readonly<Record<string, string>>): string {
  const lines = Object.entries(files).map(([path, text]) => `  ${path}: ${hashText(text)}`);
  return `input:\n${lines.join("\n")}\n`;
}

const PLAN_INPUT = { "issue.md": ISSUE, "plan/parts/01.md": PART };

/** A light Change planned and verified, without its gate. */
const planned: Tree = {
  [`${DIR}/issue.md`]: ISSUE,
  [`${DIR}/design/light.md`]: LIGHT,
  [`${DIR}/plan/parts/01.md`]: PART,
  [`${DIR}/plan/verify-1.md`]: `---\nverdict: pass\n${input(PLAN_INPUT)}---\n`,
};

const gated: Tree = {
  ...planned,
  [`${DIR}/design/gate.md`]: `---\ngate: approved\nby: user\nreport: plan/verify-1.md\nscope_log: none\n${input(PLAN_INPUT)}---\n`,
};

async function changeOf(tree: Tree): Promise<StatusResult["changes"][number]> {
  let [stdout, stderr] = ["", ""];
  const code = await run({
    argv: ["run", "status", "--change", C, "--json"],
    version: "0.0.0",
    nodeVersion: "24.0.0",
    groups: [runGroup({ files: memoryFiles(tree), cwd: ROOT, git: fakeGit() })],
    stdout: (text) => (stdout += text),
    stderr: (text) => (stderr += text),
  });
  expect({ code, stderr }).toEqual({ code: 0, stderr: "" });
  const [change] = statusResult.parse(JSON.parse(stdout)).changes;
  if (change === undefined) throw new Error("no change");
  return change;
}

const where = (change: StatusResult["changes"][number]): string =>
  `${change.stage}: ${change.reason}`;

describe("bdk run status: a light design", () => {
  it("is at design until the scenarios are written", async () => {
    const change = await changeOf({
      [`${DIR}/issue.md`]: PROPOSAL,
      [`${DIR}/design/light.md`]: LIGHT,
    });
    expect(where(change)).toBe("design: light design: issue.md has no ## Acceptance scenarios");
  });

  it("goes from its scenarios to the plan without a design report", async () => {
    const change = await changeOf({
      [`${DIR}/issue.md`]: ISSUE,
      [`${DIR}/design/light.md`]: LIGHT,
    });
    expect(where(change)).toBe("plan: no plan part in plan/parts/");
  });

  it("comes back to design for its one gate after a passing plan", async () => {
    expect(where(await changeOf(planned))).toBe(
      "design: no gate approves the light design and its plan",
    );
  });

  it("is at execute once the gate approves the scenarios and the plan", async () => {
    const change = await changeOf(gated);
    expect(change.stage).toBe("execute");
    expect(change.stale).toEqual([]);
  });

  it("a part edited after the gate makes the plan report stale, then the gate", async () => {
    const change = await changeOf({ ...gated, [`${DIR}/plan/parts/01.md`]: `${PART}edited\n` });
    expect(where(change)).toBe("plan: plan/verify-1.md is stale: plan/parts/01.md changed");
    expect(change.stale.map((each) => each.file)).toEqual(["plan/verify-1.md", "design/gate.md"]);
  });

  it("design: full takes the default path with its design report", async () => {
    const change = await changeOf({
      [`${DIR}/issue.md`]: ISSUE,
      [`${DIR}/design/light.md`]: "---\ndesign: full\nby: bdk:scenarios-draft\n---\n",
    });
    expect(where(change)).toBe("design: no design/verify-N.md");
  });

  it("a sub-issue with a design of its own starts at design, without scenarios", async () => {
    const change = await changeOf({
      [`${DIR}/issue.md`]: `${PROPOSAL}\n## Key decisions\n\nThe parent's, #7, bind this one.\n`,
      [`${DIR}/design/light.md`]:
        "---\ndesign: full\nby: split of v3-7-export\nparent: v3-7-export\n---\n",
    });
    expect(where(change)).toBe("design: issue.md has no ## Acceptance scenarios");
  });

  it("refuses a light.md with another key", async () => {
    let stdout = "";
    const code = await run({
      argv: ["run", "status", "--change", C, "--json"],
      version: "0.0.0",
      nodeVersion: "24.0.0",
      groups: [
        runGroup({
          files: memoryFiles({
            [`${DIR}/issue.md`]: ISSUE,
            [`${DIR}/design/light.md`]: "---\ndesign: light\nby: user\nsize: small\n---\n",
          }),
          cwd: ROOT,
          git: fakeGit(),
        }),
      ],
      stdout: (text) => (stdout += text),
      stderr: () => undefined,
    });
    expect(code).toBe(3);
    expect(stdout).toContain("env/invalid-run-state");
  });
});
