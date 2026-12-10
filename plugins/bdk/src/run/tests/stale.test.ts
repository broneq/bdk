import { describe, expect, it } from "vitest";

import { run } from "../../shared/cli/index.ts";
import { hashText, staleBy } from "../domain/inputs.ts";
import { runGroup } from "../index.ts";
import { inputsResult } from "../schema/inputs.ts";
import { statusResult } from "../schema/status.ts";
import type { StatusResult } from "../schema/status.ts";
import { memoryFiles, ROOT } from "./files.ts";

// Input hashes and stale files (ADR-0031, `docs/bdk/concepts/run-state.md`, "Input hashes"): a
// verifier report or publication record whose recorded input no longer matches the run files
// counts as missing, and so does every file after it; a current publication record stands for its
// stage (ADR-0041); `bdk run inputs` prints the input to record.

type Tree = Record<string, string>;

const C = "v3-7-csv";
const DIR = `.bdk/runs/${C}`;

const ISSUE =
  "## Proposal\n\n### Acceptance\n- AC-1 x\n\n## Acceptance scenarios\n\n### S\n- WHEN a\n- THEN b\n\n## Key decisions\n\n### D1: x\n";
const EDITED = ISSUE.replace("AC-1 x", "AC-1 y");
const PART_1 = "---\nid: '01'\n---\n# Part 01\n";
const PART_2 = "---\nid: '02'\n---\n# Part 02\n";

function input(files: Readonly<Record<string, string>>): string {
  const lines = Object.entries(files).map(([path, text]) => `  ${path}: ${hashText(text)}`);
  return `input:\n${lines.join("\n")}\n`;
}

const report = (verdict: string, inputs: Readonly<Record<string, string>>): string =>
  `---\nverdict: ${verdict}\n${input(inputs)}---\n\n## Must address\n- None.\n`;
const published = (inputs: Readonly<Record<string, string>>, comment = "c1"): string =>
  `---\ncomment: "https://github.com/o/r/issues/7#issuecomment-${comment}"\n${input(inputs)}---\n`;
const PLAN_INPUT = { "issue.md": ISSUE, "plan/parts/01.md": PART_1, "plan/parts/02.md": PART_2 };

/** A Change on the default path, planned against `ISSUE` and the two parts, every input recorded. */
function planned(issue = ISSUE): Tree {
  return {
    [`${DIR}/issue.md`]: issue,
    [`${DIR}/design/verify-1.md`]: report("pass", { "issue.md": ISSUE }),
    [`${DIR}/design/published.md`]: published({ "issue.md": ISSUE }),
    [`${DIR}/plan/parts/01.md`]: PART_1,
    [`${DIR}/plan/parts/02.md`]: PART_2,
    [`${DIR}/plan/verify-1.md`]: report("pass", PLAN_INPUT),
    [`${DIR}/plan/published.md`]: published(PLAN_INPUT, "c2"),
  };
}

/** `tree` without the run files whose run-directory-relative path `gone` matches. */
function without(tree: Tree, gone: RegExp): Tree {
  return Object.fromEntries(
    Object.entries(tree).filter(([path]) => !gone.test(path.slice(DIR.length + 1))),
  );
}

const committed = (status = "done"): Tree => ({
  [`${DIR}/state.json`]: JSON.stringify({
    version: 1,
    parts: { "01": { status, attempts: 1 }, "02": { status: "pending", attempts: 0 } },
  }),
});

async function bdk(
  tree: Tree,
  argv: readonly string[],
): Promise<{ code: number; stdout: string; stderr: string }> {
  let [stdout, stderr] = ["", ""];
  const code = await run({
    argv,
    version: "0.0.0",
    nodeVersion: "24.0.0",
    groups: [runGroup({ files: memoryFiles(tree), cwd: ROOT })],
    stdout: (text) => (stdout += text),
    stderr: (text) => (stderr += text),
  });
  return { code, stdout, stderr };
}

async function changeOf(tree: Tree): Promise<StatusResult> {
  const { code, stdout, stderr } = await bdk(tree, ["run", "status", "--json"]);
  expect({ code, stderr }).toEqual({ code: 0, stderr: "" });
  return statusResult.parse(JSON.parse(stdout));
}

describe("staleBy", () => {
  const a = hashText("a");
  const b = hashText("b");

  it("is null for the same input", () => {
    expect(staleBy({ "issue.md": a }, { "issue.md": a })).toBeNull();
  });

  it("names a changed, a gone and a new file, issue.md first", () => {
    expect(staleBy({ "issue.md": a, "plan/parts/01.md": a }, { "issue.md": b })).toBe(
      "issue.md changed",
    );
    expect(staleBy({ "issue.md": a, "plan/parts/01.md": a }, { "issue.md": a })).toBe(
      "plan/parts/01.md is gone",
    );
    expect(staleBy({ "issue.md": a }, { "issue.md": a, "plan/parts/02.md": b })).toBe(
      "plan/parts/02.md is new",
    );
  });

  it("hashes text to 16 hex digits", () => {
    expect(hashText("a")).toMatch(/^[0-9a-f]{16}$/);
    expect(hashText("a")).not.toBe(hashText("b"));
  });
});

describe("bdk run status: stale by input hash", () => {
  it("the default path with every input current is at execute", async () => {
    expect(await changeOf(planned())).toMatchObject({ stage: "execute", stale: [] });
  });

  it("issue.md edited after a passing design puts the Change back to design verification", async () => {
    expect(await changeOf(without(planned(EDITED), /^plan\//))).toEqual(
      expect.objectContaining({
        stage: "design",
        row: 2,
        step: null,
        reason: "design/verify-1.md is stale: issue.md changed",
        stale: [
          { file: "design/verify-1.md", why: "issue.md changed" },
          { file: "design/published.md", why: "issue.md changed" },
        ],
      }),
    );
  });

  it("issue.md edited after the plan puts back both the design and the plan", async () => {
    expect(await changeOf(planned(EDITED))).toMatchObject({
      stage: "design",
      reason: "design/verify-1.md is stale: issue.md changed",
      stale: [
        { file: "design/verify-1.md", why: "issue.md changed" },
        { file: "design/published.md", why: "issue.md changed" },
        { file: "plan/verify-1.md", why: "issue.md changed" },
        { file: "plan/published.md", why: "issue.md changed" },
      ],
    });
  });

  it("an edited, a new or a removed plan part makes only the plan stale", async () => {
    expect(
      await changeOf({ ...planned(), [`${DIR}/plan/parts/02.md`]: `${PART_2}more\n` }),
    ).toMatchObject({
      stage: "plan",
      row: 3,
      reason: "plan/verify-1.md is stale: plan/parts/02.md changed",
      stale: [
        { file: "plan/verify-1.md", why: "plan/parts/02.md changed" },
        { file: "plan/published.md", why: "plan/parts/02.md changed" },
      ],
    });
    expect(await changeOf({ ...planned(), [`${DIR}/plan/parts/03.md`]: "x" })).toMatchObject({
      stage: "plan",
      reason: "plan/verify-1.md is stale: plan/parts/03.md is new",
    });
    expect(await changeOf(without(planned(), /^plan\/parts\/02\.md$/))).toMatchObject({
      stage: "plan",
      reason: "plan/verify-1.md is stale: plan/parts/02.md is gone",
    });
  });

  it("a split file changed after the design report makes the design stale", async () => {
    expect(
      await changeOf({ ...planned(), [`${DIR}/design/split.json`]: '{"sub-issues":[]}' }),
    ).toMatchObject({
      stage: "design",
      reason: "design/verify-1.md is stale: design/split.json is new",
    });
  });

  it("a design published before an edit is stale even when a later report verified the edit", async () => {
    expect(
      await changeOf({
        ...planned(EDITED),
        [`${DIR}/design/verify-2.md`]: report("pass", { "issue.md": EDITED }),
      }),
    ).toMatchObject({
      stage: "design",
      reason: "design/published.md is stale: issue.md changed",
      stale: [
        { file: "design/published.md", why: "issue.md changed" },
        { file: "plan/verify-1.md", why: "issue.md changed" },
        { file: "plan/published.md", why: "issue.md changed" },
      ],
    });
  });

  it("a stale plan with a committed part stops: revert or a new Change", async () => {
    expect(await changeOf({ ...planned(EDITED), ...committed() })).toMatchObject({
      stage: "design",
      row: 2,
      step: "stale-after-execute",
      reason:
        "design/verify-1.md is stale (issue.md changed) after 1 committed part (01): revert the branch or start a new Change",
    });
    expect(
      await changeOf({
        ...planned(),
        [`${DIR}/plan/parts/02.md`]: "edited",
        ...committed(),
      }),
    ).toMatchObject({ stage: "plan", row: 3, step: "stale-after-execute" });
  });

  it("a stale plan without a committed part is planned again, not stopped", async () => {
    expect(await changeOf({ ...planned(EDITED), ...committed("blocked") })).toMatchObject({
      stage: "design",
      step: null,
    });
  });

  it("once a review round exists, an edited issue.md stales nothing: the review owns it", async () => {
    expect(
      await changeOf({
        ...planned(EDITED),
        ...committed(),
        [`${DIR}/state.json`]: JSON.stringify({
          version: 1,
          parts: { "01": { status: "done", attempts: 1 }, "02": { status: "done", attempts: 1 } },
        }),
        [`${DIR}/review/round-1/findings.jsonl`]: "",
      }),
    ).toMatchObject({ stage: "auto-review", stale: [] });
  });

  it("a current publication record stands for its stage: the stale report before it is not named", async () => {
    // A run rebuilt from the tracker: the old reports judged files the tracker replaced.
    const rebuilt = {
      ...planned(EDITED),
      [`${DIR}/design/published.md`]: published({ "issue.md": EDITED }),
      [`${DIR}/plan/published.md`]: published({ ...PLAN_INPUT, "issue.md": EDITED }, "c2"),
    };
    expect(await changeOf(rebuilt)).toMatchObject({ stage: "execute", stale: [] });
  });

  it("a report or publication record written without an input counts as current", async () => {
    const legacy = planned(EDITED);
    legacy[`${DIR}/design/verify-1.md`] = "---\nverdict: pass\n---\n";
    legacy[`${DIR}/design/published.md`] = "---\ncomment: x\n---\n";
    legacy[`${DIR}/plan/verify-1.md`] = "---\nverdict: pass\n---\n";
    legacy[`${DIR}/plan/published.md`] = "---\ncomment: y\n---\n";
    expect(await changeOf(legacy)).toMatchObject({ stage: "execute", stale: [] });
  });

  it("rejects an input hash that is not 16 hex digits", async () => {
    const { code, stdout } = await bdk(
      {
        ...planned(),
        [`${DIR}/plan/verify-1.md`]: "---\nverdict: pass\ninput:\n  issue.md: abc\n---\n",
      },
      ["run", "status", "--json"],
    );
    expect(code).toBe(3);
    expect(stdout).toMatch(/plan\/verify-1\.md: input\.issue\.md: a hash has 16 hex digits/);
  });
});

describe("manual steps in any order reach the stage of the default path", () => {
  // The default path: design, verify, publish, plan, verify, publish. A user who edits issue.md (a
  // grilling session), verifies the design again, publishes it again and verifies and publishes
  // the plan again ends with the same files that count, so `bdk run status` gives the same stage.
  const EDITED_PLAN = { ...PLAN_INPUT, "issue.md": EDITED };
  const manual: Tree = {
    ...planned(EDITED),
    [`${DIR}/design/verify-2.md`]: report("pass", { "issue.md": EDITED }),
    [`${DIR}/design/published.md`]: published({ "issue.md": EDITED }),
    [`${DIR}/plan/verify-2.md`]: report("pass", EDITED_PLAN),
    [`${DIR}/plan/published.md`]: published(EDITED_PLAN, "c2"),
  };

  it.each([
    ["the default path", planned()],
    ["an edit verified again at each stage", manual],
    [
      "a plan drafted and verified before the design was published again",
      {
        ...manual,
        [`${DIR}/design/published.md`]: published({ "issue.md": EDITED }, "c3"),
      },
    ],
  ])("%s is at execute", async (_, tree) => {
    expect(await changeOf(tree)).toMatchObject({ stage: "execute", row: 4, stale: [] });
  });

  it.each([
    ["design verified, not published yet", "the design is not published"],
    ["plan drafted without its report", "no plan/verify-N.md"],
  ])("%s gives the same stage by both paths", async (what, reason) => {
    const gone = what.startsWith("design")
      ? /^(design\/published\.md|plan\/.*)$/
      : /^plan\/(verify-|published)/;
    const byDefault = await changeOf(without(planned(), gone));
    expect(byDefault).toMatchObject({ reason, stale: [] });
    expect(await changeOf(without(manual, gone))).toEqual(byDefault);
  });
});

describe("bdk run status <change>", () => {
  it("reads the Change it names", async () => {
    const { code, stdout } = await bdk(planned(EDITED), ["run", "status", C, "--json"]);
    expect(code).toBe(0);
    expect(statusResult.parse(JSON.parse(stdout))).toMatchObject({
      change: C,
      stage: "design",
      warnings: [],
    });
  });

  it("prints the stale files in the text form", async () => {
    const { code, stdout } = await bdk(planned(EDITED), ["run", "status", C]);
    expect(code).toBe(0);
    expect(stdout).toBe(
      [
        `change ${C}: design (row 2): design/verify-1.md is stale: issue.md changed`,
        "  stale: design/verify-1.md (issue.md changed)",
        "  stale: design/published.md (issue.md changed)",
        "  stale: plan/verify-1.md (issue.md changed)",
        "  stale: plan/published.md (issue.md changed)",
        "parts:",
        "  01  pending  attempts 0",
        "  02  pending  attempts 0",
        "",
      ].join("\n"),
    );
  });

  it("usage/invalid-argument for an unsafe name, env/no-change for a missing directory", async () => {
    expect(await bdk({}, ["run", "status", "../x", "--json"])).toMatchObject({ code: 2 });
    const missing = await bdk({}, ["run", "status", C, "--json"]);
    expect(missing.code).toBe(3);
    expect(JSON.parse(missing.stdout)).toMatchObject({ error: { code: "env/no-change" } });
  });
});

describe("bdk run inputs", () => {
  it("prints the design input: issue.md and a proposed split", async () => {
    const tree = {
      [`${DIR}/issue.md`]: ISSUE,
      [`${DIR}/design/split.json`]: "{}",
      [`${DIR}/design/sub-api.md`]: "api",
      [`${DIR}/design/verify-1.md`]: "not an input",
    };
    const { code, stdout } = await bdk(tree, ["run", "inputs", C, "--for", "design"]);
    expect(code).toBe(0);
    expect(stdout).toBe(
      input({ "issue.md": ISSUE, "design/split.json": "{}", "design/sub-api.md": "api" }),
    );
  });

  it("prints the plan input as JSON: issue.md and every part", async () => {
    const { code, stdout } = await bdk(planned(), ["run", "inputs", C, "--for", "plan", "--json"]);
    expect(code).toBe(0);
    expect(inputsResult.parse(JSON.parse(stdout))).toEqual({
      change: C,
      for: "plan",
      input: {
        "issue.md": hashText(ISSUE),
        "plan/parts/01.md": hashText(PART_1),
        "plan/parts/02.md": hashText(PART_2),
      },
    });
  });

  it("what it prints makes a report current", async () => {
    const tree = planned(EDITED);
    const printed = await bdk(tree, ["run", "inputs", C, "--for", "design"]);
    tree[`${DIR}/design/verify-2.md`] = `---\nverdict: pass\n${printed.stdout}---\n`;
    tree[`${DIR}/design/published.md`] = `---\ncomment: x\n${printed.stdout}---\n`;
    const plan = await bdk(tree, ["run", "inputs", C, "--for", "plan"]);
    tree[`${DIR}/plan/verify-2.md`] = `---\nverdict: pass\n${plan.stdout}---\n`;
    tree[`${DIR}/plan/published.md`] = `---\ncomment: y\n${plan.stdout}---\n`;
    expect(await changeOf(tree)).toMatchObject({ stage: "execute", stale: [] });
  });

  it("usage/invalid-argument for another --for", async () => {
    expect((await bdk(planned(), ["run", "inputs", C, "--for", "execute"])).code).toBe(2);
    expect((await bdk(planned(), ["run", "inputs", C])).code).toBe(2);
  });
});
