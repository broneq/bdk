import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { run } from "../src/shared/cli/index.ts";
import { files } from "../src/shared/fs/index.ts";
import { gh } from "../src/shared/gh/index.ts";
import { git } from "../src/shared/git/index.ts";
import { trackerGroup } from "../src/tracker/index.ts";
import { checkResult } from "../src/tracker/schema/check.ts";
import { createResult } from "../src/tracker/schema/create.ts";
import { fetchResult } from "../src/tracker/schema/fetch.ts";
import { renderSplit } from "../src/tracker/render/split.ts";
import { splitResult } from "../src/tracker/schema/split.ts";
import { statesResult } from "../src/tracker/schema/states.ts";
import { syncResult } from "../src/tracker/schema/sync.ts";

// `bdk tracker` end to end (`docs/bdk/concepts/tracker-specs.md`): the frame, the slice, the
// config slice and the gh, git and file system boundaries against a temporary project whose gh is
// the offline stand-in `evals/fixtures/bin/gh`, which keeps the issues in `.git/bdk-eval/issues/`.

const GH = join(import.meta.dirname, "..", "evals", "fixtures", "bin", "gh");
const RUN = ".bdk/runs/v3-7-export";
const REPO = "acme/ledger";

let project: string;
let home: string;

beforeEach(() => {
  project = mkdtempSync(join(tmpdir(), "bdk-tracker-"));
  home = mkdtempSync(join(tmpdir(), "bdk-tracker-home-"));
  execFileSync("git", ["init", "-q", "-b", "main", project]);
  execFileSync("git", ["remote", "add", "origin", `git@github.com:${REPO}.git`], { cwd: project });
  settings("tracker:\n  kind: github\n");
});

afterEach(() => {
  rmSync(project, { recursive: true, force: true });
  rmSync(home, { recursive: true, force: true });
});

function settings(yaml: string): void {
  write(".bdk/settings.yaml", yaml);
}

function write(path: string, text: string): void {
  mkdirSync(dirname(join(project, path)), { recursive: true });
  writeFileSync(join(project, path), text);
}

function read(path: string): string {
  return readFileSync(join(project, path), "utf8");
}

interface Record {
  number: number;
  title: string;
  body?: string;
  state: "OPEN" | "CLOSED";
  url?: string;
  parent?: number;
  blockedBy?: number[];
  comments?: unknown[];
}

function issue(record: Record): void {
  write(
    `.git/bdk-eval/issues/${String(record.number)}.json`,
    JSON.stringify({
      url: `https://github.com/${REPO}/issues/${String(record.number)}`,
      ...record,
    }),
  );
}

function onGitHub(number: number): Record {
  return JSON.parse(read(`.git/bdk-eval/issues/${String(number)}.json`)) as Record;
}

async function bdk(
  args: readonly string[],
): Promise<{ code: number; stdout: string; stderr: string; json: unknown }> {
  let [stdout, stderr] = ["", ""];
  const code = await run({
    argv: [...args, "--json"],
    version: "0.0.0",
    nodeVersion: process.versions.node,
    groups: [
      trackerGroup({
        files,
        cwd: project,
        home,
        env: {},
        gh: (cwd, ghArgs, input) => gh(cwd, ghArgs, input, GH),
        git: (cwd, gitArgs) => git(cwd, gitArgs),
      }),
    ],
    stdout: (text) => (stdout += text),
    stderr: (text) => (stderr += text),
  });
  return { code, stdout, stderr, json: stdout === "" ? undefined : JSON.parse(stdout) };
}

async function ok(args: readonly string[]): Promise<unknown> {
  const result = await bdk(args);
  expect({ code: result.code, stderr: result.stderr }).toEqual({ code: 0, stderr: "" });
  return result.json;
}

async function fails(args: readonly string[]): Promise<{ code: number; error: string }> {
  const result = await bdk(args);
  const { error } = JSON.parse(result.stdout) as { error: { code: string; message: string } };
  return { code: result.code, error: `${error.code}: ${error.message}` };
}

const BODY = "## Proposal\nExport the ledger as CSV.\n";

describe("bdk tracker fetch", () => {
  it("reads the issue, its parent, blockers, sub-issues and comments in one call", async () => {
    issue({ number: 1, title: "Epic", state: "OPEN" });
    issue({ number: 2, title: "Currencies", state: "CLOSED" });
    issue({
      number: 7,
      title: "Export",
      body: BODY,
      state: "OPEN",
      parent: 1,
      blockedBy: [2],
      comments: [
        { author: { login: "ana" }, body: "Use ; as separator", createdAt: "t", url: "u" },
      ],
    });
    issue({ number: 8, title: "Export part", state: "OPEN", parent: 7, blockedBy: [2] });

    const result = fetchResult.parse(await ok(["tracker", "fetch", "#7", "--run", "v3-7-export"]));

    expect(result).toEqual({
      ref: `${REPO}#7`,
      url: `https://github.com/${REPO}/issues/7`,
      title: "Export",
      state: "open",
      parent: { ref: `${REPO}#1`, state: "open" },
      subIssues: [
        { ref: `${REPO}#8`, title: "Export part", state: "open", blockedBy: [`${REPO}#2`] },
      ],
      blockedBy: [{ ref: `${REPO}#2`, state: "closed" }],
      files: { body: `${RUN}/issue.md`, meta: `${RUN}/issue.json` },
      calls: 1,
      source: { path: `${RUN}/source/issue.md`, written: true },
    });
    expect(read(`${RUN}/issue.md`)).toBe(BODY);
    expect(read(`${RUN}/source/issue.md`)).toBe(
      [
        `# Issue ${REPO}#7: Export`,
        "",
        `URL: https://github.com/${REPO}/issues/7`,
        "State: open",
        "",
        "## Body",
        "",
        BODY.replace(/\n+$/, ""),
        "",
        "## Comments",
        "",
        "### ana, t",
        "",
        "Use ; as separator",
        "",
      ].join("\n"),
    );
    expect(JSON.parse(read(`${RUN}/issue.json`))).toMatchObject({
      version: 1,
      tracker: "github",
      body: BODY,
      comments: [{ author: "ana", body: "Use ; as separator" }],
    });
  });

  it("keeps the source as the Change started on a later fetch", async () => {
    issue({ number: 7, title: "Export", body: BODY, state: "OPEN" });
    await ok(["tracker", "fetch", "7", "--run", "v3-7-export"]);
    issue({ number: 7, title: "Export", body: "Edited on GitHub", state: "OPEN" });

    const result = fetchResult.parse(await ok(["tracker", "fetch", "7", "--run", "v3-7-export"]));

    expect(result.source).toEqual({ path: `${RUN}/source/issue.md`, written: false });
    expect(read(`${RUN}/issue.md`)).toBe("Edited on GitHub");
    expect(read(`${RUN}/source/issue.md`)).toContain(BODY.replace(/\n+$/, ""));
    expect(read(`${RUN}/source/issue.md`)).toContain("## Comments\n\nNone.\n");
  });

  it("takes the repository from tracker.address over the origin remote", async () => {
    settings("tracker:\n  kind: github\n  address: acme/other\n");
    issue({ number: 7, title: "Export", body: BODY, state: "OPEN" });
    const result = fetchResult.parse(await ok(["tracker", "fetch", "7", "--run", "v3-7-export"]));
    expect(result.ref).toBe("acme/other#7");
  });

  it("reports what GitHub said about an issue that does not exist", async () => {
    expect(await fails(["tracker", "fetch", "9", "--run", "v3-7-export"])).toEqual({
      code: 3,
      error:
        "env/tracker-failed: GitHub refused the call: GraphQL: Could not resolve to an Issue with the number of 9.",
    });
  });

  it("refuses a run id that is not a directory name", async () => {
    expect((await fails(["tracker", "fetch", "7", "--run", "../x"])).code).toBe(2);
  });

  it("refuses a tracker other than GitHub", async () => {
    settings(
      "tracker:\n  kind: jira\n  address: https://acme.atlassian.net\n  instructions: Use the MCP server.\n",
    );
    expect(await fails(["tracker", "fetch", "7", "--run", "v3-7-export"])).toEqual({
      code: 3,
      error: "env/tracker-not-github: tracker.kind is jira: bdk tracker reaches GitHub only",
    });
  });

  it("needs a GitHub repository when tracker.address is absent", async () => {
    execFileSync("git", ["remote", "remove", "origin"], { cwd: project });
    expect(await fails(["tracker", "fetch", "7", "--run", "v3-7-export"])).toEqual({
      code: 3,
      error:
        "env/no-repository: no tracker.address and no origin remote: no GitHub repository to use",
    });
  });
});

describe("bdk tracker create", () => {
  it("creates the issue and its local copy in one call", async () => {
    issue({ number: 3, title: "Older", state: "OPEN" });
    write("proposal.md", BODY);
    const result = createResult.parse(
      await ok([
        "tracker",
        "create",
        "--title",
        "Export",
        "--body-file",
        "proposal.md",
        "--run",
        "v3-7-export",
      ]),
    );
    expect(result).toMatchObject({ ref: `${REPO}#4`, state: "open", calls: 1 });
    expect(onGitHub(4)).toMatchObject({ title: "Export", body: BODY, state: "OPEN" });
    expect(read(`${RUN}/issue.md`)).toBe(BODY);
  });

  it("needs a title", async () => {
    write("proposal.md", BODY);
    expect(
      await fails(["tracker", "create", "--body-file", "proposal.md", "--run", "v3-7-export"]),
    ).toEqual({ code: 2, error: "usage/missing-argument: bdk tracker create needs --title" });
  });
});

describe("bdk tracker sync", () => {
  beforeEach(async () => {
    issue({ number: 7, title: "Export", body: BODY, state: "OPEN" });
    await ok(["tracker", "fetch", "7", "--run", "v3-7-export"]);
  });

  it("writes nothing and calls nothing when the run changed nothing", async () => {
    const result = syncResult.parse(await ok(["tracker", "sync", "--run", "v3-7-export"]));
    expect(result).toMatchObject({
      calls: 0,
      written: { body: false, comment: null, state: false, parentClosed: false },
    });
  });

  it("writes the edited body and a gate comment in one read and one write", async () => {
    const designed = `${BODY}\n## Acceptance scenarios\n### Header row\n- WHEN the ledger is exported\n- THEN the first row names the columns\n`;
    write(`${RUN}/issue.md`, designed);
    write(`${RUN}/gate.md`, "Design gate: approved by the user.");

    const result = syncResult.parse(
      await ok(["tracker", "sync", "--run", "v3-7-export", "--comment-file", `${RUN}/gate.md`]),
    );

    expect(result).toMatchObject({
      calls: 2,
      written: {
        body: true,
        comment: expect.stringContaining("#issuecomment-") as string,
        state: false,
      },
    });
    expect(onGitHub(7)).toMatchObject({
      body: designed,
      comments: [{ body: "Design gate: approved by the user." }],
    });
    expect(JSON.parse(read(`${RUN}/issue.json`))).toMatchObject({ body: designed });
    // The base moved with the write: a second sync has nothing to write.
    expect(syncResult.parse(await ok(["tracker", "sync", "--run", "v3-7-export"])).calls).toBe(0);
  });

  it("stops on a body changed on GitHub since the fetch, and goes through after the merge", async () => {
    write(`${RUN}/issue.md`, `${BODY}run edit\n`);
    issue({ number: 7, title: "Export", body: `${BODY}human edit\n`, state: "OPEN" });

    expect(await fails(["tracker", "sync", "--run", "v3-7-export"])).toEqual({
      code: 3,
      error: `env/body-changed: the body of ${REPO}#7 changed on GitHub since the local copy was read; GitHub's body is in ${RUN}/issue.remote.md`,
    });
    expect(read(`${RUN}/issue.remote.md`)).toBe(`${BODY}human edit\n`);
    expect(onGitHub(7).body).toBe(`${BODY}human edit\n`);

    write(`${RUN}/issue.md`, `${BODY}human edit\nrun edit\n`);
    const result = syncResult.parse(await ok(["tracker", "sync", "--run", "v3-7-export"]));
    expect(result.written.body).toBe(true);
    expect(onGitHub(7).body).toBe(`${BODY}human edit\nrun edit\n`);
  });

  it("takes a body changed on GitHub into the local copy when the run did not edit it", async () => {
    issue({ number: 7, title: "Export", body: `${BODY}human edit\n`, state: "OPEN" });
    write(`${RUN}/close.md`, "Closed by the PR.");
    await ok(["tracker", "sync", "--run", "v3-7-export", "--comment-file", `${RUN}/close.md`]);
    expect(read(`${RUN}/issue.md`)).toBe(`${BODY}human edit\n`);
    expect(onGitHub(7).body).toBe(`${BODY}human edit\n`);
  });

  it("closes and reopens the issue", async () => {
    let result = syncResult.parse(
      await ok(["tracker", "sync", "--run", "v3-7-export", "--state", "closed"]),
    );
    expect(result).toMatchObject({ state: "closed", calls: 2, written: { state: true } });
    expect(onGitHub(7).state).toBe("CLOSED");
    result = syncResult.parse(
      await ok(["tracker", "sync", "--run", "v3-7-export", "--state", "open"]),
    );
    expect(onGitHub(7).state).toBe("OPEN");
    expect(result.written.state).toBe(true);
  });

  it("refuses a state other than open or closed", async () => {
    expect((await fails(["tracker", "sync", "--run", "v3-7-export", "--state", "done"])).code).toBe(
      2,
    );
  });

  it("needs the local copy", async () => {
    expect(await fails(["tracker", "sync", "--run", "v3-9-other"])).toEqual({
      code: 3,
      error:
        "env/no-local-copy: no local copy of the issue: .bdk/runs/v3-9-other/issue.json is missing",
    });
  });
});

describe("bdk tracker sync on a sub-issue", () => {
  beforeEach(() => {
    issue({ number: 1, title: "Epic", body: "epic", state: "OPEN" });
    issue({ number: 2, title: "Part A", body: "a", state: "OPEN", parent: 1 });
    issue({ number: 3, title: "Part B", body: "b", state: "OPEN", parent: 1 });
  });

  it("closes the parent in the same write when the last open sub-issue closes", async () => {
    await ok(["tracker", "fetch", "2", "--run", "part-a"]);
    const first = syncResult.parse(
      await ok(["tracker", "sync", "--run", "part-a", "--state", "closed"]),
    );
    expect(first.written.parentClosed).toBe(false);
    expect(onGitHub(1).state).toBe("OPEN");

    await ok(["tracker", "fetch", "3", "--run", "part-b"]);
    const last = syncResult.parse(
      await ok(["tracker", "sync", "--run", "part-b", "--state", "closed"]),
    );
    expect(last).toMatchObject({
      calls: 2,
      parent: { ref: `${REPO}#1`, state: "closed" },
      written: { state: true, parentClosed: true },
    });
    expect(onGitHub(1).state).toBe("CLOSED");
  });
});

describe("bdk tracker split", () => {
  const SPLIT = {
    "sub-issues": [
      { key: "schema", title: "Ledger schema", body: "schema scenarios" },
      {
        key: "export",
        title: "CSV export",
        "body-file": "export.md",
        "blocked-by": ["schema"],
        design: "full",
      },
      { key: "docs", title: "Docs", body: "docs", "blocked-by": ["schema", "export"] },
    ],
  };

  beforeEach(async () => {
    issue({ number: 7, title: "Export", body: BODY, state: "OPEN" });
    await ok(["tracker", "fetch", "7", "--run", "v3-7-export"]);
    write(`${RUN}/split/export.md`, "export scenarios");
  });

  it("creates the sub-issues and their relations in one read and two writes", async () => {
    write(`${RUN}/split/split.json`, JSON.stringify(SPLIT));
    write(`${RUN}/issue.md`, `${BODY}edited, not synced\n`);

    const result = splitResult.parse(
      await ok(["tracker", "split", "--run", "v3-7-export", "--file", `${RUN}/split/split.json`]),
    );

    expect(result.calls).toBe(3);
    expect(result.split).toEqual([
      {
        key: "schema",
        ref: `${REPO}#8`,
        url: `https://github.com/${REPO}/issues/8`,
        created: true,
        design: "none",
      },
      {
        key: "export",
        ref: `${REPO}#9`,
        url: `https://github.com/${REPO}/issues/9`,
        created: true,
        design: "full",
      },
      {
        key: "docs",
        ref: `${REPO}#10`,
        url: `https://github.com/${REPO}/issues/10`,
        created: true,
        design: "none",
      },
    ]);
    expect(result.relationsAdded).toEqual([
      { blocked: `${REPO}#9`, blocker: `${REPO}#8` },
      { blocked: `${REPO}#10`, blocker: `${REPO}#8` },
      { blocked: `${REPO}#10`, blocker: `${REPO}#9` },
    ]);
    expect(onGitHub(9)).toMatchObject({ parent: 7, body: "export scenarios", blockedBy: [8] });
    expect(onGitHub(10)).toMatchObject({ parent: 7, blockedBy: [8, 9] });
    // The run's unsynced edit stays, and so does the base it started from.
    expect(read(`${RUN}/issue.md`)).toBe(`${BODY}edited, not synced\n`);
    expect(JSON.parse(read(`${RUN}/issue.json`))).toMatchObject({
      body: BODY,
      subIssues: [
        { ref: `${REPO}#8`, blockedBy: [] },
        { ref: `${REPO}#9`, blockedBy: [`${REPO}#8`] },
        { ref: `${REPO}#10`, blockedBy: [`${REPO}#8`, `${REPO}#9`] },
      ],
    });
  });

  it("creates only what is missing when run again", async () => {
    write(`${RUN}/split/split.json`, JSON.stringify(SPLIT));
    await ok(["tracker", "split", "--run", "v3-7-export", "--file", `${RUN}/split/split.json`]);
    const again = splitResult.parse(
      await ok(["tracker", "split", "--run", "v3-7-export", "--file", `${RUN}/split/split.json`]),
    );
    expect(again.calls).toBe(1);
    expect(again.split.map((sub) => sub.created)).toEqual([false, false, false]);
    expect(again.relationsAdded).toEqual([]);
  });

  it("refuses a split with a cycle before any call", async () => {
    write(
      `${RUN}/split/split.json`,
      JSON.stringify({
        "sub-issues": [
          { key: "a", title: "A", body: "a", "blocked-by": ["b"] },
          { key: "b", title: "B", body: "b", "blocked-by": ["a"] },
        ],
      }),
    );
    expect(
      await fails([
        "tracker",
        "split",
        "--run",
        "v3-7-export",
        "--file",
        `${RUN}/split/split.json`,
      ]),
    ).toEqual({
      code: 2,
      error: `usage/invalid-split: ${RUN}/split/split.json: blocked-by forms a cycle: a -> b -> a`,
    });
    expect(existsSync(join(project, ".git/bdk-eval/issues/8.json"))).toBe(false);
  });

  it("prints the design of each sub-issue, none when the entry names none", async () => {
    write(`${RUN}/split/split.json`, JSON.stringify(SPLIT));
    const text = renderSplit(
      splitResult.parse(
        await ok(["tracker", "split", "--run", "v3-7-export", "--file", `${RUN}/split/split.json`]),
      ),
    );
    expect(text).toContain(`schema: ${REPO}#8 created, design: none`);
    expect(text).toContain(`export: ${REPO}#9 created, design: full`);
  });

  it("refuses a design other than none or full", async () => {
    write(
      `${RUN}/split/split.json`,
      JSON.stringify({ "sub-issues": [{ key: "a", title: "A", body: "a", design: "lite" }] }),
    );
    expect(
      await fails([
        "tracker",
        "split",
        "--run",
        "v3-7-export",
        "--file",
        `${RUN}/split/split.json`,
      ]),
    ).toMatchObject({ code: 2 });
  });

  it("refuses an entry with both body and body-file", async () => {
    write(
      `${RUN}/split/split.json`,
      JSON.stringify({ "sub-issues": [{ key: "a", title: "A", body: "a", "body-file": "x.md" }] }),
    );
    expect(
      await fails([
        "tracker",
        "split",
        "--run",
        "v3-7-export",
        "--file",
        `${RUN}/split/split.json`,
      ]),
    ).toEqual({
      code: 2,
      error: `usage/invalid-split: ${RUN}/split/split.json: sub-issues.0: needs exactly one of body and body-file`,
    });
  });
});

describe("bdk tracker states", () => {
  it("reads the state of several issues in one call", async () => {
    issue({ number: 1, title: "One", state: "OPEN" });
    issue({ number: 2, title: "Two", state: "CLOSED" });
    const result = statesResult.parse(
      await ok([
        "tracker",
        "states",
        "--issue",
        "1",
        "--issue",
        `https://github.com/${REPO}/issues/2`,
      ]),
    );
    expect(result).toEqual({
      issues: [
        {
          ref: `${REPO}#1`,
          title: "One",
          state: "open",
          url: `https://github.com/${REPO}/issues/1`,
        },
        {
          ref: `${REPO}#2`,
          title: "Two",
          state: "closed",
          url: `https://github.com/${REPO}/issues/2`,
        },
      ],
      calls: 1,
    });
  });

  it("needs an issue", async () => {
    expect((await fails(["tracker", "states"])).code).toBe(2);
  });

  it("refuses a reference it cannot read", async () => {
    expect(await fails(["tracker", "states", "--issue", "acme"])).toEqual({
      code: 2,
      error: "usage/invalid-argument: acme is not an issue reference",
    });
  });
});

describe("bdk tracker check", () => {
  const SPEC = [
    "## Proposal",
    "Export the ledger as CSV.",
    "",
    "### Acceptance",
    "- AC-1 The export holds every entry.",
    "",
    "## Acceptance scenarios",
    "None.",
    "",
  ].join("\n");
  const changed = SPEC.replace("every entry", "every entry and its currency");

  function synced(body: string): void {
    write(
      `${RUN}/issue.json`,
      JSON.stringify({
        version: 1,
        tracker: "github",
        id: "I_7",
        ref: `${REPO}#7`,
        url: `https://github.com/${REPO}/issues/7`,
        title: "Export",
        state: "open",
        body,
        parent: null,
        subIssues: [],
        blockedBy: [],
        comments: [],
      }),
    );
  }

  it("passes a body in the format with no AC changed", async () => {
    write(`${RUN}/issue.md`, SPEC);
    synced(SPEC);
    expect(checkResult.parse(await ok(["tracker", "check", "--run", "v3-7-export"]))).toEqual({
      file: `${RUN}/issue.md`,
      ok: true,
      problems: [],
      acChanges: [],
    });
  });

  it("answers no for an AC changed without a scope-log entry after the last gate", async () => {
    write(`${RUN}/issue.md`, changed);
    synced(SPEC);
    write(
      `${RUN}/scope-log.md`,
      "# Scope log\n\n## SL-1\n- AC: AC-1\n- By: user\n\n## SL-2\n- AC: AC-1\n- By: needs-user\n",
    );
    write(`${RUN}/design/gate.md`, "---\nscope_log: SL-1\n---\n");
    const result = await bdk(["tracker", "check", "--run", "v3-7-export"]);
    expect(result.code).toBe(1);
    expect(checkResult.parse(result.json).acChanges).toEqual([
      {
        id: "AC-1",
        before: "AC-1 The export holds every entry.",
        after: "AC-1 The export holds every entry and its currency.",
        logged: false,
      },
    ]);
  });

  it("passes the change once a later scope-log entry names the AC", async () => {
    write(`${RUN}/issue.md`, changed);
    synced(SPEC);
    write(`${RUN}/scope-log.md`, "## SL-1\n- AC: AC-1\n\n## SL-2\n- AC: AC-1\n- By: user\n");
    write(`${RUN}/design/gate.md`, "---\nscope_log: SL-1\n---\n");
    const result = checkResult.parse(await ok(["tracker", "check", "--run", "v3-7-export"]));
    expect(result.ok).toBe(true);
    expect(result.acChanges.map((change) => change.logged)).toEqual([true]);
  });

  it("checks the format alone without issue.json, and answers no on a problem", async () => {
    write(`${RUN}/issue.md`, "## Idea\nLater.\n");
    const result = await bdk(["tracker", "check", "--run", "v3-7-export"]);
    expect(result.code).toBe(1);
    expect(checkResult.parse(result.json).problems).toEqual([
      { where: "issue.md", message: "no ## Proposal heading" },
    ]);
  });

  it("needs the local copy", async () => {
    expect(await fails(["tracker", "check", "--run", "v3-7-export"])).toEqual({
      code: 3,
      error: `env/no-local-copy: no local copy of the issue: ${RUN}/issue.md is missing`,
    });
  });
});
