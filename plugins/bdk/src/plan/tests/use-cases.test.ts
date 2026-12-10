import { describe, expect, it } from "vitest";

import { CliError } from "../../shared/cli/index.ts";
import type { Entry, Files } from "../../shared/fs/index.ts";
import { checkResult } from "../schema/check.ts";
import { check } from "../use-cases/check.ts";
import type { PlanDeps } from "../use-cases/check.ts";

// `bdk plan check` over an in-memory project (`docs/bdk/concepts/stages.md`).

const ROOT = "/work/app";
const PARTS = ".bdk/runs/x/plan/parts";
const CONFIGURED = {
  [`${ROOT}/.bdk/settings.yaml`]: "",
};

function memory(tree: Record<string, string>): Files & { readonly writes: string[] } {
  const writes: string[] = [];
  return {
    writes,
    readText: (path) => tree[path],
    list(dir) {
      const entries = new Map<string, boolean>();
      for (const path of Object.keys(tree)) {
        if (!path.startsWith(`${dir}/`)) continue;
        const [name = "", ...rest] = path.slice(dir.length + 1).split("/");
        entries.set(name, rest.length > 0 || entries.get(name) === true);
      }
      if (entries.size === 0) return undefined;
      return [...entries]
        .map(([name, dir]): Entry => ({ name, dir }))
        .sort((a, b) => (a.name < b.name ? -1 : 1));
    },
    writeText: (path) => writes.push(path),
    appendText: (path) => writes.push(path),
    remove: (path) => writes.push(path),
  };
}

function part(id: string, deps: string[], files: string[], tasks = 2): string {
  return [
    "---",
    `id: "${id}"`,
    `depends-on: [${deps.map((dep) => `"${dep}"`).join(", ")}]`,
    "files:",
    ...files.map((file) => `  - ${file}`),
    "---",
    "",
    "## Pattern",
    "",
    "- New: a test part.",
    "",
    "## Tasks",
    "",
    ...Array.from({ length: tasks }, (_, i) => `${String(i + 1)}. task`),
    "",
  ].join("\n");
}

function deps(
  tree: Record<string, string>,
  cwd = ROOT,
): PlanDeps & { files: { writes: string[] } } {
  return { files: memory(tree), cwd, home: "/home/me", env: {} };
}

function error(run: () => unknown): CliError {
  try {
    run();
  } catch (caught) {
    if (caught instanceof CliError) return caught;
    throw caught;
  }
  throw new Error("no error");
}

describe("check", () => {
  it("checks a plan without problems under the default limits", () => {
    const d = deps({
      ...CONFIGURED,
      [`${ROOT}/${PARTS}/01.md`]: part("01", [], ["src/a.ts"]),
      [`${ROOT}/${PARTS}/02.md`]: part("02", ["01"], ["src/b.ts"]),
    });
    const result = check(d, PARTS);
    expect(checkResult.parse(result)).toEqual(result);
    expect(result).toMatchObject({
      ok: true,
      limits: { maxTasks: 5, maxFiles: 10, maxBytes: 8192, maxContextTokens: 120000 },
      waves: [
        { wave: 1, parts: ["01"] },
        { wave: 2, parts: ["02"] },
      ],
      problems: [],
    });
    expect(d.files.writes).toEqual([]);
  });

  it("takes the limits from the configuration and an absolute directory", () => {
    const d = deps({
      ...CONFIGURED,
      [`${ROOT}/.bdk/settings.yaml`]: "plan:\n  part:\n    max-tasks: 7\n",
      [`${ROOT}/${PARTS}/01.md`]: part("01", [], ["src/a.ts"], 6),
    });
    const result = check(d, `${ROOT}/${PARTS}`);
    expect(result.limits).toEqual({
      maxTasks: 7,
      maxFiles: 10,
      maxBytes: 8192,
      maxContextTokens: 120000,
    });
    expect(result.ok).toBe(true);
  });

  it("resolves the directory against a working directory below the root", () => {
    const d = deps(
      { ...CONFIGURED, [`${ROOT}/${PARTS}/01.md`]: part("01", [], ["src/a.ts"]) },
      `${ROOT}/.bdk`,
    );
    expect(check(d, "runs/x/plan/parts").parts.map((p) => p.id)).toEqual(["01"]);
  });

  it("names stray .md files and ignores other files and directories", () => {
    const d = deps({
      ...CONFIGURED,
      [`${ROOT}/${PARTS}/01.md`]: part("01", [], ["src/a.ts"]),
      [`${ROOT}/${PARTS}/02-login.md`]: "x",
      [`${ROOT}/${PARTS}/notes.txt`]: "x",
      [`${ROOT}/${PARTS}/old/03.md`]: "x",
    });
    const result = check(d, PARTS);
    expect(result.parts.map((p) => p.id)).toEqual(["01"]);
    expect(result.problems).toEqual([
      { check: "name", parts: [], message: "02-login.md is not a part file; a part is NN.md" },
    ]);
  });

  it("checks the parts against the scenarios of --issue, resolved against the working directory", () => {
    const issue = ".bdk/runs/x/issue.md";
    const d = deps({
      ...CONFIGURED,
      [`${ROOT}/${issue}`]:
        "## Proposal\n\n## Acceptance scenarios\n\n### Count flag\n- WHEN x\n- THEN y\n\n### Void entries\n",
      [`${ROOT}/${PARTS}/01.md`]: part("01", [], ["src/a.ts"]).replace(
        "## Tasks",
        "## Acceptance scenarios\n\n- Scenario: Count flag\n\n## Tasks",
      ),
    });
    const result = check(d, PARTS, issue);
    expect(checkResult.parse(result)).toEqual(result);
    expect(result.issue).toEqual({
      path: issue,
      scenarios: ["Count flag", "Void entries"],
      acs: [],
    });
    expect(result.ok).toBe(false);
    expect(result.problems).toEqual([
      {
        check: "scenario-coverage",
        parts: [],
        message: `scenario "Void entries" of ${issue} is named by no part`,
      },
    ]);
    expect(check(d, PARTS).issue).toBeNull();
  });

  it("checks the AC ids of an issue without scenarios (ADR-0038)", () => {
    const issue = ".bdk/runs/x/issue.md";
    const d = deps({
      ...CONFIGURED,
      [`${ROOT}/${issue}`]:
        "## Proposal\n\n### Acceptance\n\n- AC-1 counts\n- ~~AC-2 dropped~~\n- AC-3 prints\n",
      [`${ROOT}/${PARTS}/01.md`]: part("01", [], ["src/a.ts"]).replace(
        "## Tasks",
        "## Acceptance scenarios\n\n- AC-1: counts\n\n## Tasks",
      ),
    });
    const result = check(d, PARTS, issue);
    expect(result.issue).toEqual({ path: issue, scenarios: [], acs: ["AC-1", "AC-3"] });
    expect(result.problems).toEqual([
      { check: "scenario-coverage", parts: [], message: `AC-3 of ${issue} is named by no part` },
    ]);
  });

  it("reports a missing issue file", () => {
    const d = deps({ ...CONFIGURED, [`${ROOT}/${PARTS}/01.md`]: part("01", [], ["src/a.ts"]) });
    const failed = error(() => check(d, PARTS, "issue.md"));
    expect([failed.code, failed.message]).toEqual([
      "env/issue-missing",
      "the issue file issue.md does not exist",
    ]);
  });

  it("reports a missing directory", () => {
    const failed = error(() => check(deps(CONFIGURED), "plan/parts"));
    expect([failed.code, failed.message]).toEqual([
      "env/plan-missing",
      "the plan directory plan/parts does not exist",
    ]);
  });

  it("reports an unconfigured project before reading the plan", () => {
    const failed = error(() =>
      check(deps({ [`${ROOT}/.git/HEAD`]: "", [`${ROOT}/plan/parts/01.md`]: "" }), "plan/parts"),
    );
    expect([failed.code, failed.message, failed.hint]).toEqual([
      "env/not-configured",
      `BDK is not configured in ${ROOT}: .bdk/settings.yaml missing`,
      "Run /bdk:setup.",
    ]);
  });

  it("reports an invalid configuration", () => {
    const failed = error(() =>
      check(
        deps({
          ...CONFIGURED,
          [`${ROOT}/.bdk/settings.yaml`]: "plan:\n  part:\n    max-files: many\n",
        }),
        PARTS,
      ),
    );
    expect([failed.code, failed.message, failed.hint]).toEqual([
      "env/config-invalid",
      "the BDK configuration has 1 problem",
      "Run bdk config check.",
    ]);
  });
});
