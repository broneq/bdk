import { describe, expect, it } from "vitest";

import { run } from "../../shared/cli/index.ts";
import { checklistDefinition, itemStates, parseChecklist } from "../domain/checklist.ts";
import { hashText } from "../domain/inputs.ts";
import { runGroup } from "../index.ts";
import { checklistResult } from "../schema/checklist.ts";
import { inputsResult } from "../schema/inputs.ts";
import { memoryFiles, ROOT } from "./files.ts";

// The rules checklist of a Change (`docs/bdk/concepts/run-state.md`, "The rules checklist"):
// `bdk run checklist` checks its format and lists the items not closed; its definition, not the
// items' status, joins the plan input (ADR-0031).

type Tree = Record<string, string>;

const C = "v3-7-csv";
const DIR = `.bdk/runs/${C}`;
const HEAD = "| Item | Kind | Check | Status | Evidence |\n|---|---|---|---|---|\n";

function checklist(
  rows01: string,
  rows02 = "| 02.BDK-CQ-1 | rule | Naming. | open |  |\n",
): string {
  return `# Checklist\n\n## Part 01\n\n${HEAD}${rows01}\n## Part 02\n\n${HEAD}${rows02}`;
}

const OPEN_01 = [
  "| 01.BDK-CQ-1 | rule | Naming: Descriptive identifiers. | open |  |",
  "| 01.KD-1 | plan | The export reuses `toCsv` (key decision D1). | open |  |",
  "| 01.OWN-1 | own | Empty ledger prints only the header \\| no rows. | open |  |",
  "",
].join("\n");

const FILLED_01 = [
  "| 01.BDK-CQ-1 | rule | Naming: Descriptive identifiers. | ok | src/export.ts: names spelled out |",
  "| 01.KD-1 | plan | The export reuses `toCsv` (key decision D1). | violation | src/export.ts:12 builds rows by hand |",
  "| 01.OWN-1 | own | Empty ledger prints only the header \\| no rows. | n/a | no ledger code changed |",
  "",
].join("\n");

const PARTS: Tree = {
  [`${DIR}/issue.md`]: "## Proposal\n",
  [`${DIR}/plan/parts/01.md`]: "---\nid: '01'\n---\n",
  [`${DIR}/plan/parts/02.md`]: "---\nid: '02'\n---\n",
};

function finding(id: string, item: string, extra: string[] = []): string {
  return [
    JSON.stringify({ type: "finding", id, source: "review-group", summary: "x", item }),
    ...extra,
    "",
  ].join("\n");
}

async function bdk(tree: Tree, argv: readonly string[]): Promise<{ code: number; stdout: string }> {
  let stdout = "";
  const code = await run({
    argv,
    version: "0.0.0",
    nodeVersion: "24.0.0",
    groups: [runGroup({ files: memoryFiles(tree), cwd: ROOT })],
    stdout: (text) => (stdout += text),
    stderr: () => undefined,
  });
  return { code, stdout };
}

async function result(tree: Tree, ...flags: string[]) {
  const { code, stdout } = await bdk(tree, ["run", "checklist", C, ...flags, "--json"]);
  return { code, result: checklistResult.parse(JSON.parse(stdout)) };
}

describe("parseChecklist", () => {
  it("reads the items of each part, a pipe escaped inside a cell", () => {
    const parsed = parseChecklist(checklist(FILLED_01));
    expect(parsed.problems).toEqual([]);
    expect(parsed.parts).toEqual(["01", "02"]);
    expect(parsed.items.map((item) => [item.id, item.kind, item.status])).toEqual([
      ["01.BDK-CQ-1", "rule", "ok"],
      ["01.KD-1", "plan", "violation"],
      ["01.OWN-1", "own", "n/a"],
      ["02.BDK-CQ-1", "rule", "open"],
    ]);
    expect(parsed.items[2]?.check).toBe("Empty ledger prints only the header | no rows.");
  });

  it("reports a wrong id, kind, status, a closed item without evidence and a stray section", () => {
    const parsed = parseChecklist(
      [
        "## Part 01",
        HEAD,
        "| 02.X | rule | c | open |  |",
        "| 01.Y | note | c | done |  |",
        "| 01.Z | own | c | ok |  |",
        "| 01.Z2 | own | c |",
        "## Notes",
        "| 01.W | own | c | open |  |",
      ].join("\n"),
    );
    expect(parsed.items).toEqual([]);
    expect(parsed.problems).toEqual([
      'line 5: item id "02.X" must start with "01."',
      'line 6: kind "note" must be one of rule, plan, own; status "done" must be one of open, ok, violation, n/a',
      "line 7: status ok needs its evidence",
      "line 8: a row needs 5 cells (Item, Kind, Check, Status, Evidence), found 3",
      'line 9: a section heading must be "## Part NN"',
      'line 10: a row outside a "## Part NN" section',
    ]);
  });
});

describe("itemStates", () => {
  const items = parseChecklist(checklist(FILLED_01)).items;

  it("closes ok and n/a, and an open or violation item only by not-a-problem, accept or defer", () => {
    const decided = (level: string | null, decision: string | null) =>
      itemStates(items, [{ id: "f-1", item: "01.KD-1", level, decision }]).find(
        (item) => item.id === "01.KD-1",
      )?.closed;
    expect(itemStates(items, []).map((item) => item.closed)).toEqual([true, false, true, false]);
    expect(decided("should-fix", "fix")).toBe(false);
    expect(decided("should-fix", null)).toBe(false);
    expect(decided("not-a-problem", null)).toBe(true);
    expect(decided("should-fix", "accept")).toBe(true);
    expect(decided("blocker", "defer")).toBe(true);
  });
});

describe("bdk run checklist", () => {
  it("lists the open and violation items; --closed answers no while one has no decision", async () => {
    const tree = { ...PARTS, [`${DIR}/checklist.md`]: checklist(FILLED_01) };
    const plain = await result(tree);
    expect(plain.code).toBe(0);
    expect(plain.result.counts).toEqual({
      items: 4,
      open: 1,
      ok: 1,
      violation: 1,
      "n/a": 1,
      closed: 2,
    });
    expect(plain.result.unclosed.map((item) => item.id)).toEqual(["01.KD-1", "02.BDK-CQ-1"]);
    expect((await result(tree, "--closed")).code).toBe(1);
    const text = await bdk(tree, ["run", "checklist", C, "--closed"]);
    expect(text.stdout).toBe(
      [
        `${DIR}/checklist.md: 4 items, 2 closed. Status: 1 open, 1 ok, 1 violation, 1 n/a.`,
        "",
        "not closed:",
        "  01.KD-1 violation (plan): The export reuses `toCsv` (key decision D1). - src/export.ts:12 builds rows by hand",
        "  02.BDK-CQ-1 open (rule): Naming.",
        "",
      ].join("\n"),
    );
  });

  it("closes an item by a decision in any review round, and passes --closed once all are", async () => {
    const tree = {
      ...PARTS,
      [`${DIR}/checklist.md`]: checklist(FILLED_01),
      [`${DIR}/review/round-1/findings.jsonl`]: finding("f-000000000001", "01.KD-1", [
        JSON.stringify({ type: "level", id: "f-000000000001", level: "should-fix" }),
        JSON.stringify({ type: "decision", id: "f-000000000001", decision: "accept" }),
      ]),
      [`${DIR}/review/round-2/findings.jsonl`]: finding("f-000000000002", "02.BDK-CQ-1", [
        JSON.stringify({ type: "level", id: "f-000000000002", level: "not-a-problem" }),
      ]),
    };
    const closed = await result(tree, "--closed");
    expect(closed.code).toBe(0);
    expect(closed.result.unclosed).toEqual([]);
    expect(closed.result.decided).toEqual([
      { id: "01.KD-1", status: "violation", finding: "f-000000000001" },
      { id: "02.BDK-CQ-1", status: "open", finding: "f-000000000002" },
    ]);
  });

  it("warns of a finding that names an item the checklist does not list", async () => {
    const tree = {
      ...PARTS,
      [`${DIR}/checklist.md`]: checklist(FILLED_01),
      [`${DIR}/review/round-1/findings.jsonl`]: finding("f-000000000003", "03.X"),
    };
    expect((await result(tree)).result.warnings).toEqual([
      "finding f-000000000003 names item 03.X, which checklist.md does not list",
    ]);
  });

  it("answers no on a format problem and a part without its section", async () => {
    const tree = {
      ...PARTS,
      [`${DIR}/plan/parts/03.md`]: "---\nid: '03'\n---\n",
      [`${DIR}/checklist.md`]: checklist(OPEN_01),
    };
    const { code, result: found } = await result(tree);
    expect(code).toBe(1);
    expect(found.problems).toEqual(['plan/parts/03.md has no "## Part 03" section']);
  });

  it("says there is no checklist, and does not answer no for it", async () => {
    const { code, result: found } = await result(PARTS, "--closed");
    expect(code).toBe(0);
    expect(found.exists).toBe(false);
    expect((await bdk(PARTS, ["run", "checklist", C])).stdout).toBe(
      `${DIR}/checklist.md: no checklist\n`,
    );
  });
});

describe("the checklist in the plan input", () => {
  async function planInput(tree: Tree): Promise<Record<string, string>> {
    const { stdout } = await bdk(tree, ["run", "inputs", C, "--for", "plan", "--json"]);
    return inputsResult.parse(JSON.parse(stdout)).input;
  }

  it("hashes the items without their status and evidence", async () => {
    const open = await planInput({ ...PARTS, [`${DIR}/checklist.md`]: checklist(OPEN_01) });
    const filled = await planInput({ ...PARTS, [`${DIR}/checklist.md`]: checklist(FILLED_01) });
    expect(Object.keys(open)).toEqual([
      "issue.md",
      "checklist.md",
      "plan/parts/01.md",
      "plan/parts/02.md",
    ]);
    expect(filled["checklist.md"]).toBe(open["checklist.md"]);
    expect(open["checklist.md"]).toBe(hashText(checklistDefinition(checklist(OPEN_01))));
  });

  it("changes with an item's check, and leaves the input without a checklist as it was", async () => {
    const open = await planInput({ ...PARTS, [`${DIR}/checklist.md`]: checklist(OPEN_01) });
    const edited = await planInput({
      ...PARTS,
      [`${DIR}/checklist.md`]: checklist(OPEN_01.replace("Descriptive", "Short")),
    });
    expect(edited["checklist.md"]).not.toBe(open["checklist.md"]);
    expect(Object.keys(await planInput(PARTS))).toEqual([
      "issue.md",
      "plan/parts/01.md",
      "plan/parts/02.md",
    ]);
  });
});
