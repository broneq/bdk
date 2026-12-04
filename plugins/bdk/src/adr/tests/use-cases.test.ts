import { describe, expect, it } from "vitest";

import { CliError } from "../../shared/cli/index.ts";
import { acceptSchema } from "../schema/accept.ts";
import { checkSchema } from "../schema/check.ts";
import { forSchema } from "../schema/for.ts";
import { indexSchema } from "../schema/index.ts";
import { rejectSchema } from "../schema/reject.ts";
import { statusSchema } from "../schema/status.ts";
import { acceptAdrs } from "../use-cases/accept.ts";
import { checkProject } from "../use-cases/check.ts";
import type { AdrDeps } from "../use-cases/deps.ts";
import { adrsFor } from "../use-cases/for.ts";
import { writeIndex } from "../use-cases/index.ts";
import { rejectAdrs } from "../use-cases/reject.ts";
import { updateStatus } from "../use-cases/status.ts";
import { memory } from "./memory.ts";

// The `bdk adr` commands over an in-memory project (ADR-0028); every result parses with its schema.

const ROOT = "/work/app";

const record = (frontmatter: string, title: string) =>
  `---\n${frontmatter}\n---\n\n# ${title}\n\nWhy.\n`;

function project(
  tree: Record<string, string> = {},
  settings = "",
  moduleNames?: () => readonly string[] | null,
  issueStates?: AdrDeps["issueStates"],
) {
  const files = memory({
    [`${ROOT}/.bdk/settings.yaml`]: settings,
    ...Object.fromEntries(Object.entries(tree).map(([path, text]) => [`${ROOT}/${path}`, text])),
  });
  const deps: AdrDeps = { files, cwd: ROOT, home: "/home/me", env: {}, moduleNames, issueStates };
  return { files, deps, read: (path: string) => files.readText(`${ROOT}/${path}`) };
}

const TREE = {
  "docs/adr/global/0001-monorepo.md": record(
    "status: accepted\ndate: 2026-01-01",
    "ADR-0001: One repository",
  ),
  "docs/adr/api/0002-polling.md": record(
    "status: superseded\ndate: 2026-01-02\nsuperseded_by: ADR-0003\ngoverns: src/api/**",
    "Poll the API",
  ),
  "docs/adr/api/0003-sse.md": record(
    "status: accepted\ndate: 2026-02-01\nsupersedes: ADR-0002\ngoverns: [src/api/**]\nissues: ['#12', '#13']",
    "Server-sent events",
  ),
};

describe("bdk adr index", () => {
  it("writes the index of the modules layout and reports unchanged on a second run", () => {
    const { deps, read } = project(TREE);
    const first = indexSchema.parse(writeIndex(deps));
    expect(first).toEqual({ file: "docs/adr/README.md", adrs: 3, changed: true, skipped: [] });
    expect(read("docs/adr/README.md")).toContain(
      "| [ADR-0002](api/0002-polling.md) | Poll the API | superseded by ADR-0003 | 2026-01-02 | api | `src/api/**` |",
    );
    expect(writeIndex(deps).changed).toBe(false);
  });

  it("uses the flat layout and a configured index path", () => {
    const { deps, read } = project(
      { "doc/decisions/0001-a.md": record("status: proposed\ndate: 2026-01-01", "A") },
      "docs:\n  adr:\n    dir: doc/decisions\n    layout: flat\n    index: doc/DECISIONS.md\n",
    );
    expect(writeIndex(deps)).toMatchObject({ file: "doc/DECISIONS.md", adrs: 1 });
    expect(read("doc/DECISIONS.md")).toContain(
      "| [ADR-0001](decisions/0001-a.md) | A | proposed | 2026-01-01 | - | - |",
    );
  });

  it("leaves an unreadable record out and names it", () => {
    const { deps } = project({ ...TREE, "docs/adr/global/0004-x.md": "# No frontmatter\n" });
    expect(writeIndex(deps)).toMatchObject({
      adrs: 3,
      skipped: [{ id: "ADR-0004", file: "docs/adr/global/0004-x.md" }],
    });
  });
});

describe("bdk adr check", () => {
  it("passes a project whose index is current, and one without ADRs", () => {
    const { deps } = project(TREE);
    writeIndex(deps);
    expect(checkSchema.parse(checkProject(deps))).toEqual({
      ok: true,
      dir: "docs/adr",
      adrs: 3,
      modules: false,
      problems: [],
    });
    expect(checkProject(project().deps)).toMatchObject({ ok: true, adrs: 0 });
  });

  it("fails a stale index after a record changes", () => {
    const { deps, files } = project(TREE);
    writeIndex(deps);
    files.writeText(
      `${ROOT}/docs/adr/global/0001-monorepo.md`,
      record("status: deprecated\ndate: 2026-01-01", "One repository"),
    );
    expect(checkProject(deps).problems.map((problem) => problem.check)).toEqual(["index"]);
  });

  it("checks module directories against the module map when there is one", () => {
    const { deps } = project(TREE, "", () => ["web"]);
    writeIndex(deps);
    expect(checkProject(deps)).toMatchObject({
      ok: false,
      modules: true,
      problems: [{ check: "module", file: "docs/adr/api/0002-polling.md" }],
    });
  });

  it("reports a record directly in the directory of the modules layout", () => {
    const { deps } = project({
      "docs/adr/0001-a.md": record("status: accepted\ndate: 2026-01-01", "A"),
    });
    expect(checkProject(deps).problems.map((problem) => problem.check)).toEqual(["layout"]);
  });
});

describe("bdk adr status", () => {
  it("adds the pull request, derives the status from the issues and rewrites the index", () => {
    const { deps, read } = project(TREE);
    writeIndex(deps);
    const result = statusSchema.parse(
      updateStatus(deps, { adr: "ADR-0003", pr: "#40", closed: ["#12"], open: ["13"] }),
    );
    expect(result).toEqual({
      issue: null,
      records: [
        {
          id: "ADR-0003",
          file: "docs/adr/api/0003-sse.md",
          previous: "accepted",
          status: "partially-implemented",
          issues: [
            { issue: "#12", state: "closed" },
            { issue: "#13", state: "open" },
          ],
          "implemented-by": ["#40"],
        },
      ],
      index: "docs/adr/README.md",
      written: true,
    });
    expect(read("docs/adr/api/0003-sse.md")).toContain("status: partially-implemented\n");
    expect(read("docs/adr/api/0003-sse.md")).toContain(
      'implemented-by:\n  - "#40"\n---\n\n# Server-sent events',
    );
    expect(checkProject(deps)).toMatchObject({ ok: true });

    updateStatus(deps, { adr: "3", pr: "#41", closed: ["12", "13"], open: [] });
    expect(read("docs/adr/api/0003-sse.md")).toContain("status: implemented\n");
    expect(read("docs/adr/README.md")).toContain("| implemented |");
  });

  const failure = (deps: AdrDeps, adr: string, closed: string[] = [], open: string[] = []) => {
    try {
      updateStatus(deps, { adr, closed, open });
    } catch (error) {
      if (error instanceof CliError) return error.code;
      throw error;
    }
    return "ok";
  };

  it("refuses an unknown, superseded or unparseable record and missing issue states", () => {
    const { deps } = project(TREE);
    expect(failure(deps, "ADR-0009")).toBe("env/adr-missing");
    expect(failure(deps, "x")).toBe("usage/invalid-argument");
    expect(failure(deps, "2")).toBe("env/adr-not-accepted");
    expect(failure(deps, "3", ["12"])).toBe("usage/invalid-argument");
    expect(failure(deps, "3", ["12", "13", "14"])).toBe("usage/invalid-argument");
  });

  it("takes every accepted record listing --issue and reads the other issues from the tracker", () => {
    const asked: string[][] = [];
    const { deps } = project(TREE, "", undefined, (refs) => {
      asked.push([...refs]);
      return refs.map(() => "open" as const);
    });
    writeIndex(deps);
    const result = statusSchema.parse(
      updateStatus(deps, {
        issue: "https://github.com/acme/app/issues/12",
        pr: "#40",
        closed: [],
        open: [],
      }),
    );
    expect(asked).toEqual([["#13"]]);
    expect(result.records.map((each) => [each.id, each.status, each.issues])).toEqual([
      [
        "ADR-0003",
        "partially-implemented",
        [
          { issue: "#12", state: "closed" },
          { issue: "#13", state: "open" },
        ],
      ],
    ]);
    expect(checkProject(deps)).toMatchObject({ ok: true });
  });

  it("writes nothing and asks no tracker when no accepted record lists the issue", () => {
    const { deps, read } = project(TREE, "", undefined, () => {
      throw new Error("no tracker call expected");
    });
    const result = updateStatus(deps, { issue: "#99", pr: "#40", closed: [], open: [] });
    expect(result).toMatchObject({ records: [], written: false });
    expect(read("docs/adr/README.md")).toBeUndefined();
  });

  it("refuses --issue together with a record or states, and a missing tracker", () => {
    const { deps } = project(TREE);
    const code = (input: Parameters<typeof updateStatus>[1]) => {
      try {
        updateStatus(deps, input);
      } catch (error) {
        if (error instanceof CliError) return error.code;
        throw error;
      }
      return "ok";
    };
    expect(code({ adr: "3", issue: "#12", closed: [], open: [] })).toBe("usage/invalid-argument");
    expect(code({ closed: [], open: [] })).toBe("usage/invalid-argument");
    expect(code({ issue: "#12", closed: ["#13"], open: [] })).toBe("usage/invalid-argument");
    expect(code({ issue: "#12", closed: [], open: [] })).toBe("env/no-tracker");
  });
});

describe("an ADR across two sub-issues", () => {
  it("moves proposed -> accepted at the gate, then partially-implemented and implemented at each close", () => {
    const closed = new Set<string>();
    const { deps, read } = project(
      {
        "docs/adr/global/0001-ledger.md": record(
          "status: proposed\ndate: 2026-12-04\ngoverns: src/ledger/**",
          "Store the ledger as JSON lines",
        ),
      },
      "",
      undefined,
      (refs) => refs.map((ref) => (closed.has(ref) ? "closed" : "open")),
    );
    const file = "docs/adr/global/0001-ledger.md";

    acceptSchema.parse(
      acceptAdrs(deps, { adrs: ["ADR-0001"], issues: ["acme/app#21", "acme/app#22"] }),
    );
    expect(read(file)).toContain("status: accepted\n");
    expect(read("docs/adr/README.md")).toContain("| accepted |");

    updateStatus(deps, {
      issue: "acme/app#21",
      pr: "https://github.com/acme/app/pull/30",
      closed: [],
      open: [],
    });
    closed.add("acme/app#21");
    expect(read(file)).toContain("status: partially-implemented\n");

    updateStatus(deps, {
      issue: "acme/app#22",
      pr: "https://github.com/acme/app/pull/31",
      closed: [],
      open: [],
    });
    expect(read(file)).toContain("status: implemented\n");
    expect(read(file)).toContain(
      "implemented-by:\n  - https://github.com/acme/app/pull/30\n  - https://github.com/acme/app/pull/31\n",
    );
    expect(read("docs/adr/README.md")).toContain("| implemented |");
    expect(checkProject(deps)).toMatchObject({ ok: true });
  });
});

describe("bdk adr accept", () => {
  const PROPOSED = {
    ...TREE,
    "docs/adr/global/0004-queue.md": record("status: proposed\ndate: 2026-03-01", "A queue"),
  };

  it("accepts a proposed record with its issues, and again only adds issues", () => {
    const { deps, read } = project(PROPOSED);
    const first = acceptSchema.parse(acceptAdrs(deps, { adrs: ["4"], issues: ["#7"] }));
    expect(first.records).toEqual([
      {
        id: "ADR-0004",
        file: "docs/adr/global/0004-queue.md",
        previous: "proposed",
        status: "accepted",
        issues: ["#7"],
      },
    ]);
    const again = acceptAdrs(deps, { adrs: ["ADR-0004"], issues: ["7", "#8"] });
    expect(again.records[0]?.issues).toEqual(["#7", "#8"]);
    expect(read("docs/adr/global/0004-queue.md")).toContain('issues:\n  - "#7"\n  - "#8"\n');
    expect(checkProject(deps)).toMatchObject({ ok: true });
  });

  it("refuses a record in another status, and writes none of the records named", () => {
    const { deps, read } = project(PROPOSED);
    expect(() => acceptAdrs(deps, { adrs: ["4", "2"], issues: [] })).toThrow(
      /ADR-0002 is superseded/,
    );
    expect(read("docs/adr/global/0004-queue.md")).toContain("status: proposed");
    expect(() => acceptAdrs(deps, { adrs: [], issues: [] })).toThrow(CliError);
  });
});

describe("bdk adr reject", () => {
  it("deletes a proposed record and rewrites the index; refuses a record in force", () => {
    const { deps, read } = project({
      ...TREE,
      "docs/adr/global/0004-queue.md": record("status: proposed\ndate: 2026-03-01", "A queue"),
    });
    expect(() => rejectAdrs(deps, { adrs: ["3"] })).toThrow(/ADR-0003 is accepted/);
    const result = rejectSchema.parse(rejectAdrs(deps, { adrs: ["ADR-0004"] }));
    expect(result).toEqual({
      removed: [{ id: "ADR-0004", file: "docs/adr/global/0004-queue.md" }],
      index: "docs/adr/README.md",
    });
    expect(read("docs/adr/global/0004-queue.md")).toBeUndefined();
    expect(read("docs/adr/README.md")).not.toContain("ADR-0004");
    expect(checkProject(deps)).toMatchObject({ ok: true });
  });
});

describe("bdk adr for", () => {
  it("prints the records in force binding the paths, relative to the root", () => {
    const { deps } = project(TREE);
    const result = forSchema.parse(
      adrsFor({ ...deps, cwd: `${ROOT}/src` }, ["api/client.ts", "ui/app.ts"]),
    );
    expect(result.files).toEqual(["src/api/client.ts", "src/ui/app.ts"]);
    expect(result.adrs.map((adr) => [adr.id, adr.matched])).toEqual([
      ["ADR-0001", []],
      ["ADR-0003", ["src/api/client.ts"]],
    ]);
  });
});
