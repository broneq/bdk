import { describe, expect, it } from "vitest";

import { run } from "../../shared/cli/index.ts";
import { checkOf } from "../domain/checklist.ts";
import { rulesGroup } from "../index.ts";
import { checklistSchema } from "../schema/checklist.ts";
import type { RulesDeps } from "../use-cases/for.ts";
import { memory } from "./memory.ts";

// `bdk rules checklist` (`docs/bdk/concepts/rules.md`, "The rules checklist").

const ROOT = "/work/app";
const PACK = "/plugin/rules";

function rule(stages: string, text: string, paths = '["**"]'): string {
  return `---\nkind: house\npaths: ${paths}\nstages: [${stages}]\n---\n\n${text}\n`;
}

function deps(): RulesDeps {
  return {
    files: memory({
      [`${ROOT}/.bdk/settings.yaml`]: [
        "languages: [typescript]",
        "rules:",
        "  API-1:",
        '    paths: ["src/api/**"]',
        "    text: Validate input at the edge | no req.body. Handlers parse first.",
        "",
      ].join("\n"),
      [`${PACK}/code-quality/BDK-CQ-1.md`]: rule(
        "execute, review",
        "**Naming.** Descriptive identifiers; no abbreviations unless idiomatic for the language.",
      ),
      [`${PACK}/code-quality/BDK-CQ-4.md`]: rule(
        "execute, review",
        "**Comments.** Write no new comment; say it in the code. A comment that narrates becomes a function.",
      ),
      [`${PACK}/architecture/BDK-ARCH-3.md`]: rule("design", "**ISP.** Small interfaces."),
      [`${PACK}/languages/typescript/BDK-TS-7.md`]: rule(
        "execute",
        "**Avoid `enum`; reach for `as const` objects or unions.** Runtime `enum` emits objects.",
        '["**/*.ts"]',
      ),
    }),
    cwd: ROOT,
    home: "/home/me",
    env: {},
    pack: PACK,
  };
}

async function bdk(argv: readonly string[]): Promise<{ exit: number; stdout: string }> {
  let stdout = "";
  const exit = await run({
    argv,
    version: "0.0.0",
    nodeVersion: "22.18.0",
    groups: [rulesGroup(deps())],
    stdout: (text) => (stdout += text),
    stderr: () => undefined,
  });
  return { exit, stdout };
}

describe("checkOf", () => {
  it("takes the bold lead and the first sentence after it", () => {
    expect(
      checkOf("**Comments.** Write no new comment; say it in the code. A comment becomes."),
    ).toBe("Comments: Write no new comment; say it in the code.");
  });

  it("keeps a lead that holds code and a sentence that starts with code", () => {
    expect(checkOf("**Avoid `enum`.** Runtime `enum` emits objects. `as const` is fine.")).toBe(
      "Avoid `enum`: Runtime `enum` emits objects.",
    );
  });

  it("takes the first sentence of a rule without a lead, on one line", () => {
    expect(checkOf("Validate input\nat the edge. Handlers parse first.")).toBe(
      "Validate input at the edge.",
    );
  });

  it("cuts a long first sentence at its first clause break outside parentheses and code", () => {
    const long = `**Pipelines.** If a feature spans a pipeline (work crossing boundaries - queue, worker) with \`a; b\` modes, emit one log per transition - ${"x".repeat(120)}.`;
    expect(checkOf(long)).toBe(
      "Pipelines: If a feature spans a pipeline (work crossing boundaries - queue, worker) with `a; b` modes, emit one log per transition",
    );
  });

  it("takes the lead alone when nothing follows it", () => {
    expect(checkOf("**Small interfaces.**")).toBe("Small interfaces");
  });
});

describe("bdk rules checklist", () => {
  it("prints one open row per rule of the stage and files, ids prefixed with the part", async () => {
    const { exit, stdout } = await bdk([
      ...["rules", "checklist", "--stage", "execute", "--part", "02"],
      ...["--files", "src/api/users.ts"],
    ]);
    expect(exit).toBe(0);
    expect(stdout).toBe(
      [
        "| Item | Kind | Check | Status | Evidence |",
        "|---|---|---|---|---|",
        "| 02.BDK-CQ-1 | rule | Naming: Descriptive identifiers; no abbreviations unless idiomatic for the language. | open |  |",
        "| 02.BDK-CQ-4 | rule | Comments: Write no new comment; say it in the code. | open |  |",
        "| 02.BDK-TS-7 | rule | Avoid `enum`; reach for `as const` objects or unions: Runtime `enum` emits objects. | open |  |",
        "| 02.API-1 | rule | Validate input at the edge \\| no req.body. | open |  |",
        "",
      ].join("\n"),
    );
  });

  it("keeps the rule ids without a part, and a JSON result that matches the schema", async () => {
    const { exit, stdout } = await bdk([
      ...["rules", "checklist", "--stage", "execute", "--files", "README.md", "--json"],
    ]);
    expect(exit).toBe(0);
    const result = checklistSchema.parse(JSON.parse(stdout));
    expect(result.part).toBeNull();
    expect(result.items.map((item) => [item.id, item.rule])).toEqual([
      ["BDK-CQ-1", "BDK-CQ-1"],
      ["BDK-CQ-4", "BDK-CQ-4"],
    ]);
  });

  it("refuses a part id that is not two digits", async () => {
    const { exit, stdout } = await bdk([
      ...["rules", "checklist", "--stage", "execute", "--part", "1", "--json"],
    ]);
    expect(exit).toBe(2);
    expect(stdout).toContain("usage/invalid-argument");
  });
});
