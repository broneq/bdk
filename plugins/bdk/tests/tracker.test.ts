import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { run } from "../src/shared/cli/index.ts";
import { files } from "../src/shared/fs/index.ts";
import { gh } from "../src/shared/gh/index.ts";
import { git } from "../src/shared/git/index.ts";
import { runGroup } from "../src/run/index.ts";
import { statusResult } from "../src/run/schema/status.ts";
import { formatDesign, formatReview } from "../src/tracker/domain/publication.ts";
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
  artifacts?: { number: number; name: string; type: string; body: string; versions?: number }[];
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
      runGroup({ files, cwd: project }),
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
const DESIGNED = `${BODY}\n## Acceptance scenarios\n### Header row\n- WHEN the ledger is exported\n- THEN the first row names the columns\n\n## Key decisions\n\n### D1: The separator is ;\nThe users' locale reads it.\n`;
const PART = "---\nid: '01'\n---\n# Part 01\n\n```ts\nexport const x = 1;\n```\n";
const PUBLISH_DESIGN = ["tracker", "sync", "--run", "v3-7-export", "--publish", "design"];

/** Edits comment `index` of issue `number` on the offline GitHub, as a person would. */
function editComment(number: number, index: number, edit: (body: string) => string): void {
  const record = onGitHub(number);
  const comments = (record.comments ?? []) as { body: string }[];
  const comment = comments[index];
  if (comment === undefined) throw new Error(`no comment ${String(index)} on #${String(number)}`);
  comments[index] = { ...comment, body: edit(comment.body) };
  issue({ ...record, comments });
}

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
      rebuilt: { design: "none", plan: "none", replaced: [] },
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

  it("keeps the source as the Change started, and the run's unpublished issue.md, on a later fetch", async () => {
    issue({ number: 7, title: "Export", body: BODY, state: "OPEN" });
    await ok(["tracker", "fetch", "7", "--run", "v3-7-export"]);
    issue({ number: 7, title: "Export", body: "Edited on GitHub", state: "OPEN" });

    const result = fetchResult.parse(await ok(["tracker", "fetch", "7", "--run", "v3-7-export"]));

    expect(result.source).toEqual({ path: `${RUN}/source/issue.md`, written: false });
    expect(read(`${RUN}/issue.md`)).toBe(BODY);
    expect(JSON.parse(read(`${RUN}/issue.json`))).toMatchObject({ body: "Edited on GitHub" });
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
  it("creates the issue and records it in one call, leaving the run's issue.md as it is", async () => {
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
    expect(JSON.parse(read(`${RUN}/issue.json`))).toMatchObject({ ref: `${REPO}#4`, comments: [] });
    expect(existsSync(join(project, RUN, "issue.md"))).toBe(false);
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
      written: { comment: null, state: false, parentClosed: false, published: [] },
    });
  });

  it("publishes issue.md as the BDK design comment, edited in place, never the body", async () => {
    write(`${RUN}/issue.md`, DESIGNED);
    write(`${RUN}/scope-log.md`, "# Scope log\n\n## SL-1\n- AC: AC-1\n- By: user\n");

    const first = syncResult.parse(await ok(PUBLISH_DESIGN));

    const url = `https://github.com/${REPO}/issues/7#issuecomment-71`;
    expect(first).toMatchObject({
      calls: 2,
      written: {
        comment: null,
        published: [{ kind: "design", url, written: true, record: `${RUN}/design/published.md` }],
      },
    });
    expect(onGitHub(7).body).toBe(BODY);
    expect(onGitHub(7).comments).toEqual([
      expect.objectContaining({ body: formatDesign(DESIGNED, "SL-1") }),
    ]);
    expect(read(`${RUN}/design/published.md`)).toMatch(
      new RegExp(
        `^---\\ncomment: "${url}"\\nscope_log: "SL-1"\\ninput:\\n  issue\\.md: [0-9a-f]{16}\\n---\\n$`,
      ),
    );

    write(`${RUN}/issue.md`, `${DESIGNED}\n### D2: Quote text fields\nA description may hold ;.\n`);
    const second = syncResult.parse(await ok(PUBLISH_DESIGN));
    expect(second.written.published).toEqual([
      {
        kind: "design",
        carrier: "comment",
        url,
        written: true,
        record: `${RUN}/design/published.md`,
      },
    ]);
    expect(onGitHub(7).comments).toHaveLength(1);
    expect(JSON.stringify(onGitHub(7).comments)).toContain("D2: Quote text fields");

    const third = syncResult.parse(await ok(PUBLISH_DESIGN));
    expect(third).toMatchObject({ calls: 1, written: { published: [{ written: false }] } });
  });

  it("publishes the plan and the design together in one read and one write", async () => {
    write(`${RUN}/issue.md`, DESIGNED);
    write(`${RUN}/plan/parts/01.md`, PART);
    write(`${RUN}/plan/parts/02.md`, "---\nid: '02'\n---\n# Part 02\n");
    write(`${RUN}/checklist.md`, "# Checklist\n");
    write(`${RUN}/plan/overview.md`, "# Plan\n\n## TL;DR\n\n- Two parts.\n");

    const result = syncResult.parse(
      await ok(["tracker", "sync", "--run", "v3-7-export", "--publish", "plan"]),
    );

    expect(result.calls).toBe(2);
    expect(result.written.published.map((each) => [each.kind, each.written])).toEqual([
      ["design", true],
      ["plan", true],
    ]);
    const [design, plan] = (onGitHub(7).comments ?? []) as { body: string }[];
    expect(design?.body).toMatch(/^<!-- bdk:design scope_log=none -->\n/);
    expect(plan?.body).toMatch(/^<!-- bdk:plan issue=[0-9a-f]{16} -->\n\*\*BDK plan\*\*/);
    // The overview leads, so a reader meets the TL;DR before the parts.
    expect(plan?.body.indexOf("<!-- bdk:file plan/overview.md -->")).toBeLessThan(
      plan?.body.indexOf("<!-- bdk:file checklist.md -->") ?? 0,
    );
    expect(plan?.body).toContain("<!-- bdk:file checklist.md -->");
    expect(plan?.body).toContain("<!-- bdk:file plan/parts/01.md -->");
    // A fence inside a part gets a longer fence around it.
    expect(plan?.body).toContain("````markdown\n---\nid: '01'");
    expect(read(`${RUN}/plan/published.md`)).toMatch(/plan\/parts\/02\.md: [0-9a-f]{16}/);
  });

  it("draws the waves of the plan in its comment, which a rebuild leaves out (#551)", async () => {
    const valid = (id: string, deps: string): string =>
      `---\nid: "${id}"\ndepends-on: [${deps}]\nfiles:\n  - src/${id}.ts\n---\n# Part ${id}: Step ${id}\n`;
    write(`${RUN}/issue.md`, DESIGNED);
    write(`${RUN}/plan/parts/01.md`, valid("01", ""));
    write(`${RUN}/plan/parts/02.md`, valid("02", '"01"'));
    await ok(["tracker", "sync", "--run", "v3-7-export", "--publish", "plan"]);
    const [, plan] = (onGitHub(7).comments ?? []) as { body: string }[];
    expect(plan?.body).toContain(
      '```mermaid\nflowchart TB\n  subgraph w1["Wave 1"]\n    p01["01 Step 01"]\n  end\n  subgraph w2["Wave 2"]\n    p02["02 Step 02"]\n  end\n  p01 --> p02\n```\n',
    );
    const result = fetchResult.parse(await ok(["tracker", "fetch", "#7", "--run", "v3-7-export"]));
    expect(result.rebuilt).toEqual({ design: "current", plan: "current", replaced: [] });
  });

  it("refuses to publish a plan without a part", async () => {
    write(`${RUN}/issue.md`, DESIGNED);
    expect(await fails(["tracker", "sync", "--run", "v3-7-export", "--publish", "plan"])).toEqual({
      code: 3,
      error: `env/no-plan: nothing to publish: ${RUN}/plan/parts/ holds no part`,
    });
  });

  it("stops when the BDK comment changed on GitHub since the run read it: the tracker wins", async () => {
    write(`${RUN}/issue.md`, DESIGNED);
    await ok(PUBLISH_DESIGN);
    editComment(7, 0, (body) => body.replace("first row", "header row"));
    write(`${RUN}/issue.md`, `${DESIGNED}run edit\n`);

    expect(await fails(PUBLISH_DESIGN)).toEqual({
      code: 3,
      error: `env/comment-changed: the BDK design comment of ${REPO}#7 changed on the tracker since the run last read it`,
    });
    expect(JSON.stringify(onGitHub(7).comments)).toContain("header row");
  });

  it("refuses a --publish other than design, plan or review", async () => {
    expect(
      (await fails(["tracker", "sync", "--run", "v3-7-export", "--publish", "summary"])).code,
    ).toBe(2);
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

describe("bdk tracker fetch: the run rebuilt from the BDK comments (ADR-0041)", () => {
  const CHANGE = ["--run", "v3-7-export"];

  beforeEach(async () => {
    issue({ number: 7, title: "Export", body: BODY, state: "OPEN" });
    await ok(["tracker", "fetch", "7", ...CHANGE]);
    write(`${RUN}/issue.md`, DESIGNED);
    write(`${RUN}/plan/parts/01.md`, PART);
    write(`${RUN}/checklist.md`, "# Checklist\n");
    write(`${RUN}/plan/overview.md`, "# Plan\n");
    await ok(["tracker", "sync", ...CHANGE, "--publish", "plan"]);
  });

  async function stage(): Promise<string> {
    return statusResult.parse(await ok(["run", "status", "v3-7-export"])).stage;
  }

  it("rebuilds a run deleted locally, which resumes after the plan", async () => {
    rmSync(join(project, RUN), { recursive: true });

    const result = fetchResult.parse(await ok(["tracker", "fetch", "7", ...CHANGE]));

    expect(result.rebuilt).toEqual({ design: "rebuilt", plan: "rebuilt", replaced: [] });
    expect(read(`${RUN}/issue.md`)).toBe(DESIGNED);
    expect(read(`${RUN}/plan/parts/01.md`)).toBe(PART);
    expect(read(`${RUN}/checklist.md`)).toBe("# Checklist\n");
    expect(read(`${RUN}/plan/overview.md`)).toBe("# Plan\n");
    expect(existsSync(join(project, RUN, "design", "published.md"))).toBe(true);
    // The source is the issue as asked: BDK's own comments stay out of it.
    expect(read(`${RUN}/source/issue.md`)).toContain("## Comments\n\nNone.\n");
    expect(await stage()).toBe("execute");
  });

  it("leaves current run files as they are", async () => {
    const result = fetchResult.parse(await ok(["tracker", "fetch", "7", ...CHANGE]));
    expect(result.rebuilt).toEqual({ design: "current", plan: "current", replaced: [] });
    expect(await stage()).toBe("execute");
  });

  it("the tracker wins over a local edit: replaced, kept under replaced/", async () => {
    write(`${RUN}/issue.md`, `${DESIGNED}local edit\n`);
    write(`${RUN}/plan/parts/02.md`, "# Part 02, not published\n");

    const result = fetchResult.parse(await ok(["tracker", "fetch", "7", ...CHANGE]));

    expect(result.rebuilt).toEqual({
      design: "rebuilt",
      plan: "rebuilt",
      replaced: [`${RUN}/replaced/issue.md`, `${RUN}/replaced/plan/parts/02.md`],
    });
    expect(read(`${RUN}/issue.md`)).toBe(DESIGNED);
    expect(existsSync(join(project, RUN, "plan", "parts", "02.md"))).toBe(false);
    expect(read(`${RUN}/replaced/issue.md`)).toBe(`${DESIGNED}local edit\n`);
    expect(read(`${RUN}/replaced/plan/parts/02.md`)).toBe("# Part 02, not published\n");
    expect(await stage()).toBe("execute");
  });

  it("takes a comment edited on GitHub; a plan published against an older design turns stale", async () => {
    editComment(7, 0, (body) => body.replace("first row", "header row"));

    const result = fetchResult.parse(await ok(["tracker", "fetch", "7", ...CHANGE]));

    expect(result.rebuilt).toMatchObject({ design: "rebuilt", plan: "current" });
    expect(read(`${RUN}/issue.md`)).toContain("THEN the header row names the columns");
    const status = statusResult.parse(await ok(["run", "status", "v3-7-export"]));
    expect(status).toMatchObject({
      stage: "plan",
      stale: [{ file: "plan/published.md", why: "issue.md changed" }],
    });
  });

  it("names a comment it cannot read back and changes nothing", async () => {
    editComment(7, 1, (body) =>
      body.replace(/<!-- bdk:file [^>]+ -->\n/g, "<!-- bdk:file ../../x -->\n"),
    );

    const result = fetchResult.parse(await ok(["tracker", "fetch", "7", ...CHANGE]));

    expect(result.rebuilt.plan).toBe("unreadable: ../../x is not a plan file");
    expect(read(`${RUN}/plan/parts/01.md`)).toBe(PART);
    expect(existsSync(join(project, "x"))).toBe(false);
  });
});

describe("bdk tracker on issue artifacts (ADR-0045)", () => {
  const CHANGE = ["--run", "v3-7-export"];
  const ARTIFACTS = `https://github.com/${REPO}/issues/7/artifacts`;

  beforeEach(async () => {
    settings("tracker:\n  kind: github\n  publish: artifacts\n");
    issue({ number: 7, title: "Export", body: BODY, state: "OPEN" });
    await ok(["tracker", "fetch", "7", ...CHANGE]);
    write(`${RUN}/issue.md`, DESIGNED);
    write(`${RUN}/plan/parts/01.md`, PART);
  });

  it("publishes the design and the plan as artifacts, never as comments, and edits them in place", async () => {
    const first = syncResult.parse(await ok(["tracker", "sync", ...CHANGE, "--publish", "plan"]));

    // One REST read of the artifacts and one write per document; no GraphQL call.
    expect(first.calls).toBe(3);
    expect(first.written.published).toEqual([
      {
        kind: "design",
        carrier: "artifact",
        url: `${ARTIFACTS}/1`,
        written: true,
        record: `${RUN}/design/published.md`,
      },
      {
        kind: "plan",
        carrier: "artifact",
        url: `${ARTIFACTS}/2`,
        written: true,
        record: `${RUN}/plan/published.md`,
      },
    ]);
    expect(onGitHub(7).comments ?? []).toEqual([]);
    expect(onGitHub(7).artifacts).toEqual([
      expect.objectContaining({ number: 1, name: "BDK design", type: "generic", versions: 1 }),
      expect.objectContaining({ number: 2, name: "BDK plan", type: "plan", versions: 1 }),
    ]);
    expect(read(`${RUN}/design/published.md`)).toContain(`comment: "${ARTIFACTS}/1"`);

    const same = syncResult.parse(await ok(["tracker", "sync", ...CHANGE, "--publish", "plan"]));
    expect(same.calls).toBe(1);
    expect(same.written.published.map((each) => each.written)).toEqual([false, false]);

    write(`${RUN}/issue.md`, `${DESIGNED}\n### D2: Quote text fields\nA description may hold ;.\n`);
    const edited = syncResult.parse(
      await ok(["tracker", "sync", ...CHANGE, "--publish", "design"]),
    );
    expect(edited.calls).toBe(2);
    expect(onGitHub(7).artifacts?.[0]).toMatchObject({ number: 1, versions: 2 });
    expect(onGitHub(7).artifacts?.[0]?.body).toContain("D2: Quote text fields");
    expect(onGitHub(7).artifacts).toHaveLength(2);
  });

  it("publishes a design too long for a comment", async () => {
    write(`${RUN}/issue.md`, `${DESIGNED}\n${"x".repeat(70000)}\n`);
    const result = syncResult.parse(
      await ok(["tracker", "sync", ...CHANGE, "--publish", "design"]),
    );
    expect(result.written.published[0]).toMatchObject({ carrier: "artifact", written: true });
  });

  it("rebuilds a run deleted locally from the artifacts, in one GraphQL and one REST call", async () => {
    await ok(["tracker", "sync", ...CHANGE, "--publish", "plan"]);
    rmSync(join(project, RUN), { recursive: true });

    const result = fetchResult.parse(await ok(["tracker", "fetch", "7", ...CHANGE]));

    expect(result.calls).toBe(2);
    expect(result.rebuilt).toEqual({ design: "rebuilt", plan: "rebuilt", replaced: [] });
    expect(read(`${RUN}/issue.md`)).toBe(DESIGNED);
    expect(read(`${RUN}/plan/parts/01.md`)).toBe(PART);
    expect(read(`${RUN}/plan/published.md`)).toContain(`comment: "${ARTIFACTS}/2"`);
  });

  it("stops when an artifact changed on GitHub since the run read it; the fetch takes it", async () => {
    await ok(["tracker", "sync", ...CHANGE, "--publish", "design"]);
    const record = onGitHub(7);
    const [design] = record.artifacts ?? [];
    if (design === undefined) throw new Error("no design artifact");
    const theirs = design.body.replace("first row", "header row");
    issue({ ...record, artifacts: [{ ...design, body: theirs }] });
    write(`${RUN}/issue.md`, `${DESIGNED}local edit\n`);

    expect(await fails(["tracker", "sync", ...CHANGE, "--publish", "design"])).toEqual({
      code: 3,
      error:
        "env/comment-changed: the BDK design artifact of acme/ledger#7 changed on the tracker since the run last read it",
    });
    const fetched = fetchResult.parse(await ok(["tracker", "fetch", "7", ...CHANGE]));
    expect(fetched.rebuilt.design).toBe("rebuilt");
    expect(read(`${RUN}/issue.md`)).toContain("THEN the header row names the columns");
  });

  it("closes with the review as an artifact, the summary as a comment and the state", async () => {
    await ok(["tracker", "sync", ...CHANGE, "--publish", "design"]);
    write(`${RUN}/review/result.md`, "# Review\n\nStatus: clean\n");
    write("close.md", "Done in #12.\n");

    const result = syncResult.parse(
      await ok([
        "tracker",
        "sync",
        ...CHANGE,
        "--publish",
        "review",
        "--comment-file",
        "close.md",
        "--state",
        "closed",
      ]),
    );

    // The GraphQL read and write for the comment and the state, the REST read and the review.
    expect(result.calls).toBe(4);
    expect(result.written).toMatchObject({
      state: true,
      published: [
        { kind: "design", carrier: "artifact", written: false },
        { kind: "review", carrier: "artifact", url: `${ARTIFACTS}/2`, written: true, record: null },
      ],
    });
    expect(onGitHub(7).state).toBe("CLOSED");
    expect(onGitHub(7).comments).toEqual([expect.objectContaining({ body: "Done in #12.\n" })]);
    expect(onGitHub(7).artifacts?.[1]).toMatchObject({
      name: "BDK review",
      type: "generic",
      body: formatReview("# Review\n\nStatus: clean\n"),
    });
  });

  it("names tracker.publish when the repository refuses an artifact", async () => {
    write(".git/bdk-eval/no-artifacts", "");
    const result = await bdk(["tracker", "sync", ...CHANGE, "--publish", "design"]);
    const { error } = JSON.parse(result.stdout) as {
      error: { code: string; message: string; hint: string };
    };
    expect(result.code).toBe(3);
    expect(error).toMatchObject({
      code: "env/tracker-failed",
      message: expect.stringContaining("(writing the BDK design artifact)") as unknown,
      hint: expect.stringContaining("bdk config set tracker.publish comments") as unknown,
    });
    expect(existsSync(join(project, RUN, "design", "published.md"))).toBe(false);
  });

  it("refuses to publish a review the run does not have", async () => {
    expect(await fails(["tracker", "sync", ...CHANGE, "--publish", "review"])).toEqual({
      code: 3,
      error: "env/no-review: nothing to publish: .bdk/runs/v3-7-export/review/result.md is missing",
    });
  });
});

describe("bdk tracker sync: the review as a comment", () => {
  it("adds the BDK review comment in the one mutation of the close; no run is rebuilt from it", async () => {
    issue({ number: 7, title: "Export", body: BODY, state: "OPEN" });
    await ok(["tracker", "fetch", "7", "--run", "v3-7-export"]);
    write(`${RUN}/issue.md`, DESIGNED);
    write(`${RUN}/review/result.md`, "# Review\n");

    const result = syncResult.parse(
      await ok([
        "tracker",
        "sync",
        "--run",
        "v3-7-export",
        "--publish",
        "review",
        "--state",
        "closed",
      ]),
    );

    expect(result.calls).toBe(2);
    expect(
      result.written.published.map(({ kind, carrier, record }) => ({ kind, carrier, record })),
    ).toEqual([
      { kind: "design", carrier: "comment", record: `${RUN}/design/published.md` },
      { kind: "review", carrier: "comment", record: null },
    ]);
    expect(onGitHub(7).comments).toHaveLength(2);
    const fetched = fetchResult.parse(await ok(["tracker", "fetch", "7", "--run", "v3-7-export"]));
    expect(fetched.rebuilt).toMatchObject({ design: "current", plan: "none" });
    expect(read(`${RUN}/source/issue.md`)).toContain("## Comments\n\nNone.\n");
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
    // The run's unpublished edit stays.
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

  function synced(spec: string): void {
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
        body: "The issue as filed.",
        parent: null,
        subIssues: [],
        blockedBy: [],
        comments: [
          {
            id: "IC_7_1",
            author: "bdk",
            createdAt: "t",
            url: `https://github.com/${REPO}/issues/7#issuecomment-71`,
            body: formatDesign(spec, "SL-1"),
          },
        ],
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

  it("answers no for an AC changed without a scope-log entry after the last published design", async () => {
    write(`${RUN}/issue.md`, changed);
    synced(SPEC);
    write(
      `${RUN}/scope-log.md`,
      "# Scope log\n\n## SL-1\n- AC: AC-1\n- By: user\n\n## SL-2\n- AC: AC-1\n- By: needs-user\n",
    );
    write(`${RUN}/design/published.md`, '---\nscope_log: "SL-1"\n---\n');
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
    write(`${RUN}/design/published.md`, '---\nscope_log: "SL-1"\n---\n');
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
