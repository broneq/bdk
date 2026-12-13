import { describe, expect, it } from "vitest";

import { designPage, designShape, openScopeEntries } from "../domain/design.ts";
import type { DesignPage } from "../domain/design.ts";
import { escape, inline, markdown } from "../domain/markdown.ts";
import { planPage } from "../domain/page.ts";
import type { PlanPage } from "../domain/page.ts";
import { coverage, fileTree, patternRows, plannedFiles, sectionItems } from "../domain/summary.ts";
import type { PlanShape, ShapePart } from "../domain/summary.ts";
import { closeStops, reviewPage } from "../domain/review.ts";
import type { ReviewPage, Round } from "../domain/review.ts";
import { wavesSvg } from "../domain/waves.ts";

// The plan summary page of `bdk report html` (#551, ADR-0044): its Markdown, its model and its
// HTML, pure.

function shapePart(id: string, fields: Partial<ShapePart> = {}): ShapePart {
  return {
    id,
    title: `Title ${id}`,
    text: `# Part ${id}: Title ${id}\n`,
    dependsOn: [],
    files: [],
    deleted: [],
    tasks: 1,
    scenarios: [],
    acs: [],
    verifiedBy: [],
    patterns: [],
    wave: 1,
    ...fields,
  };
}

const SHAPE: PlanShape = {
  parts: [
    shapePart("01", {
      files: ["src/a.js", "src/old.js", "test/a.test.js"],
      deleted: ["src/old.js"],
      scenarios: ["Add one"],
      verifiedBy: ["Scenario: Add one, Scenario: Add two; test/a.test.js"],
      patterns: [
        {
          item: "`src/b.js:3-9` reads the book; a follows it",
          pattern: { kind: "code", path: "src/b.js", from: 3, to: 9 },
        },
      ],
    }),
    shapePart("02", {
      dependsOn: ["01"],
      files: ["src/a.js", "src/c.js"],
      scenarios: ["Add two"],
      wave: 2,
      patterns: [
        { item: "New: no export exists", pattern: { kind: "new" } },
        {
          item: "BDK-DP-3: one module per command",
          pattern: { kind: "rule", id: "BDK-DP-3" },
        },
      ],
    }),
  ],
  waves: [
    { wave: 1, parts: ["01"] },
    { wave: 2, parts: ["02"] },
  ],
  issue: { scenarios: ["Add one", "Add two", "Add three"], acs: ["AC-1"] },
};

describe("markdown", () => {
  it("escapes every text, so a run file injects no markup", () => {
    expect(escape(`<a href="x">'&'</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;",
    );
    expect(markdown("<script>alert(1)</script>")).toBe(
      "<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>",
    );
    expect(inline("`<b>` and **bold**")).toBe("<code>&lt;b&gt;</code> and <strong>bold</strong>");
  });

  it("keeps a link target only for http(s)", () => {
    expect(inline("[doc](https://x.dev/a)")).toBe('<a href="https://x.dev/a">doc</a>');
    expect(inline("[bad](javascript:alert)")).toBe("bad");
  });

  it("drops the frontmatter and renders headings from h3, lists, code and tables", () => {
    const html = markdown(
      [
        "---",
        'id: "01"',
        "---",
        "# Part 01",
        "",
        "1. First",
        "   - File: src/a.js",
        "2. Second",
        "",
        "```js",
        "const a = 1 < 2;",
        "```",
        "",
        "| Item | Status |",
        "|---|---|",
        "| R1 | ok |",
      ].join("\n"),
    );
    expect(html).not.toContain("id:");
    expect(html).toContain("<h3>Part 01</h3>");
    expect(html).toContain(
      "<ol><li>First<ul><li>File: src/a.js</li></ul></li><li>Second</li></ol>",
    );
    expect(html).toContain("<pre><code>const a = 1 &lt; 2;</code></pre>");
    expect(html).toContain("<td>R1</td><td>ok</td>");
  });
});

describe("summary model", () => {
  it("states each file once: new, changed when it exists, deleted when a task deletes it", () => {
    const files = plannedFiles(SHAPE, (path) => path === "src/a.js" || path === "src/old.js");
    expect(files).toEqual([
      { path: "src/a.js", parts: ["01", "02"], state: "changed" },
      { path: "src/c.js", parts: ["02"], state: "new" },
      { path: "src/old.js", parts: ["01"], state: "deleted" },
      { path: "test/a.test.js", parts: ["01"], state: "new" },
    ]);
  });

  it("builds a tree that folds a directory chain into one row", () => {
    const tree = fileTree(
      plannedFiles(
        {
          ...SHAPE,
          parts: [shapePart("01", { files: ["src/cmd/x/a.js", "src/cmd/x/b.js", "README.md"] })],
        },
        () => false,
      ),
    );
    expect(tree.files.map((file) => file.name)).toEqual(["README.md"]);
    expect(tree.dirs.map((dir) => dir.name)).toEqual(["src/cmd/x"]);
    expect(tree.dirs[0]?.files.map((file) => file.name)).toEqual(["a.js", "b.js"]);
  });

  it("lists each pattern with its reference, its sentence and its parts", () => {
    expect(patternRows(SHAPE)).toEqual([
      {
        kind: "code",
        reference: "src/b.js:3-9",
        sentence: "reads the book; a follows it",
        parts: ["01"],
      },
      { kind: "new", reference: "New", sentence: "no export exists", parts: ["02"] },
      { kind: "rule", reference: "BDK-DP-3", sentence: "one module per command", parts: ["02"] },
    ]);
  });

  it("gives each scenario its owners and the Verified by lines of each part naming it", () => {
    expect(coverage(SHAPE)).toEqual({
      kind: "scenario",
      owned: 2,
      rows: [
        { name: "Add one", owners: ["01"], mentions: { "01": 1 } },
        { name: "Add two", owners: ["02"], mentions: { "01": 1 } },
        { name: "Add three", owners: [], mentions: {} },
      ],
    });
  });

  it("covers the AC ids when the issue has no scenario; AC-1 is not AC-10", () => {
    const shape: PlanShape = {
      ...SHAPE,
      parts: [
        shapePart("01", {
          acs: ["AC-1"],
          verifiedBy: ["AC-10: test/b.test.js", "AC-1: test/a.test.js"],
        }),
      ],
      issue: { scenarios: [], acs: ["AC-1"] },
    };
    expect(coverage(shape)?.rows).toEqual([
      { name: "AC-1", owners: ["01"], mentions: { "01": 1 } },
    ]);
  });

  it("reads the items of a section without the None. item", () => {
    const text = "## Must address\n- None.\n\n## Should consider\n- S1 a\n  continued\n- S2 b\n";
    expect(sectionItems(text, "Must address")).toEqual([]);
    expect(sectionItems(text, "Should consider")).toEqual(["S1 a continued", "S2 b"]);
  });
});

describe("waves", () => {
  it("draws a column per wave and an arrow per dependency", () => {
    const svg = wavesSvg(SHAPE.waves, SHAPE.parts, (id) => `c${id}`);
    expect(svg).toContain("Wave 1");
    expect(svg).toContain("Wave 2");
    expect(svg.match(/class="edge"/g)).toHaveLength(1);
    expect(svg).toContain('class="node c02"');
  });

  it("draws nothing without a wave", () => {
    expect(wavesSvg([], [], () => "")).toBe("");
  });
});

describe("plan page", () => {
  const PAGE: PlanPage = {
    change: "add-export",
    issue: {
      title: "Export <CSV>",
      ref: "acme/app#7",
      url: "https://github.com/acme/app/issues/7",
    },
    shape: SHAPE,
    files: plannedFiles(SHAPE, () => false),
    overview: "# Plan\n\n## TL;DR\n\n- Two parts.\n\n## Risks\n\n- None.\n",
    checklist:
      "## Part 01\n\n| Item | Kind | Check | Status | Evidence |\n|---|---|---|---|---|\n| R1 | rule | x | open | |\n",
    verify: {
      path: "plan/verify-1.md",
      verdict: "pass",
      mustAddress: [],
      shouldConsider: ["S1 one"],
    },
    published: "https://github.com/acme/app/issues/7#issuecomment-1",
  };

  it("is self-contained: no script, nothing loaded from another host", () => {
    const html = planPage(PAGE);
    expect(html).not.toMatch(/<script|<link|<img|@import|src=/i);
    expect(html).toContain("<title>Plan: Export &lt;CSV&gt;</title>");
  });

  it("gives the same bytes for the same run files", () => {
    expect(planPage(PAGE)).toBe(planPage(PAGE));
  });

  it("puts the decision first: counts, what stops the plan, then the TL;DR", () => {
    const html = planPage(PAGE);
    const at = (text: string): number => html.indexOf(text);
    expect(at("2/3")).toBeGreaterThan(-1);
    expect(at("Not ready: 1 scenario not owned by exactly one part")).toBeGreaterThan(at("2/3"));
    expect(at('id="tldr"')).toBeGreaterThan(at("Not ready"));
    expect(at('id="files"')).toBeGreaterThan(at('id="risks"'));
    expect(at('id="patterns"')).toBeGreaterThan(at('id="files"'));
    expect(at('id="waves"')).toBeGreaterThan(at('id="patterns"'));
    expect(at('id="coverage"')).toBeGreaterThan(at('id="waves"'));
    expect(at('id="parts"')).toBeGreaterThan(at('id="coverage"'));
    expect(at('id="checklist"')).toBeGreaterThan(at('id="parts"'));
    expect(html).toContain("1 item: 1 open, 0 ok, 0 violation, 0 n/a");
  });

  it("says ready with /bdk:execute when every scenario is owned, verified and published", () => {
    const shape = { ...SHAPE, issue: { scenarios: ["Add one", "Add two"], acs: [] } };
    expect(planPage({ ...PAGE, shape })).toContain("Ready: <code>/bdk:execute add-export</code>");
    expect(planPage({ ...PAGE, shape, published: undefined })).toContain("Verified, not published");
  });
});

describe("edge cases of the page", () => {
  it("renders blockquotes, links with emphasis, struck text and lists that close deeper levels", () => {
    expect(markdown("> quoted *text*")).toBe(
      "<blockquote><p>quoted <em>text</em></p></blockquote>",
    );
    expect(inline("[**doc**](https://x.dev) ~~old~~")).toBe(
      '<a href="https://x.dev"><strong>doc</strong></a> <del>old</del>',
    );
    expect(markdown("- a\n  - b\n    - c\n- d\n  continued")).toBe(
      "<ul><li>a<ul><li>b<ul><li>c</li></ul></li></ul></li><li>d continued</li></ul>",
    );
    expect(markdown("~~~\nraw <x>\n~~~\nafter\n")).toBe(
      "<pre><code>raw &lt;x&gt;</code></pre>\n<p>after</p>",
    );
    expect(markdown("---\nunclosed\n")).toContain("unclosed");
  });

  it("draws a wave with an unknown dependency and a long title over two cut lines", () => {
    const svg = wavesSvg(
      [{ wave: 1, parts: ["01", "02"] }],
      [
        {
          id: "01",
          title: "Supercalifragilisticexpialidocious-and-more words follow here and keep going on",
          dependsOn: ["09"],
        },
        { id: "02", title: "", dependsOn: [] },
      ],
      () => "c",
    );
    expect(svg).not.toContain('class="edge"');
    expect(svg).toContain("…");
    expect(svg).toContain("<title>Part 02</title>");
  });

  it("states a plan not ready, with no overview, no report, no checklist and an unreadable pattern", () => {
    const shape: PlanShape = {
      parts: [
        shapePart("01", {
          wave: null,
          acs: ["AC-1"],
          patterns: [
            { item: "like the rest", pattern: { kind: "invalid", text: "like the rest" } },
          ],
        }),
        shapePart("02", { acs: ["AC-1"], title: "" }),
      ],
      waves: [{ wave: 1, parts: ["02"] }],
      issue: { scenarios: [], acs: ["AC-1", "AC-2"] },
    };
    const html = planPage({
      change: "x",
      issue: { ref: "acme/app#7" },
      shape,
      files: [],
      overview: undefined,
      checklist: undefined,
      verify: {
        path: "plan/verify-1.md",
        verdict: "fail",
        mustAddress: ["M1 x"],
        shouldConsider: [],
      },
      published: "comment-12",
    });
    expect(html).toContain("No <code>plan/overview.md</code>");
    expect(html).toContain(
      "Not ready: 1 part without a wave; 2 criteria not owned by exactly one part; the last verification says fail",
    );
    expect(html).toContain("No wave:");
    expect(html).toContain("unreadable");
    expect(html).toContain("twice");
    expect(html).toContain("uncovered");
    expect(html).toContain("<b>Part 02</b>");
    expect(html).not.toContain('id="checklist"');
    expect(html).toContain(" · acme/app#7</p>");
    expect(html).toMatch(/<div class="stat-value">yes<\/div>/);
  });

  it("says when nothing has a wave, no pattern is named and the issue names nothing", () => {
    const shape: PlanShape = { parts: [shapePart("01", { wave: null })], waves: [], issue: null };
    const html = planPage({
      change: "x",
      issue: {},
      shape,
      files: [],
      overview: undefined,
      checklist: undefined,
      verify: undefined,
      published: undefined,
    });
    expect(html).toContain("No part has a wave.");
    expect(html).toContain("No part names a pattern.");
    expect(html).toContain("The issue names no scenarios.");
    expect(html).not.toContain('href="#risks"');
    expect(coverage(shape)).toBeNull();
  });
});

describe("design page", () => {
  const ISSUE = [
    "## Proposal",
    "### Intent",
    "> Export <the> book",
    "### Acceptance",
    "- AC-1: Export a month.",
    "- ~~AC-2: Export fast.~~",
    "## Acceptance scenarios",
    "### Export a month",
    "- WHEN it runs",
    "- THEN it prints",
    "Scope changed by the user: SL-2 dropped AC-2.",
    "## Key decisions",
    "### D1: One module",
    "```",
    "### not a heading",
    "```",
    "Decided without the user: one place.",
    "### Risks",
    "- [big] -> stream",
    "### Living documentation",
    "- None.",
    "## User experience",
    "### Export screen",
    "A button.",
  ].join("\n");

  it("reads the criteria, scenarios, decisions, risks and the lines a reader must see", () => {
    const shape = designShape(ISSUE);
    expect(shape.intent).toBe("> Export <the> book");
    expect(shape.criteria).toEqual([
      { id: "AC-1", text: "Export a month.", struck: false },
      { id: "AC-2", text: "Export fast.", struck: true },
    ]);
    expect(shape.scenarios.map((each) => each.title)).toEqual(["Export a month"]);
    expect(shape.decisions.map((each) => each.title)).toEqual(["D1: One module"]);
    expect(shape.decisions[0]?.body).toContain("### not a heading");
    expect(shape.risks).toEqual(["[big] -> stream"]);
    expect(shape.living).toEqual([]);
    expect(shape.userExperience).toContain("### Export screen");
    expect(shape.flags).toEqual([
      { kind: "Scope changed by the user", text: "SL-2 dropped AC-2.", under: "Export a month" },
      { kind: "Decided without the user", text: "one place.", under: "D1: One module" },
    ]);
    expect(designShape("## Acceptance scenarios\nSplit into sub-issues.\n").splitScenarios).toBe(
      true,
    );
  });

  it("finds the scope-log entries that wait for the user", () => {
    expect(
      openScopeEntries(
        "## SL-1\n- By: needs-user\n## SL-2\n- By: needs-user\n## SL-3\n- Answers: SL-2\n- By: user\n",
      ),
    ).toEqual(["SL-1"]);
  });

  const PAGE: DesignPage = {
    change: "add-export",
    issue: { title: "Export <CSV>" },
    shape: designShape(ISSUE),
    split: undefined,
    verify: {
      path: "design/verify-2.md",
      verdict: "pass",
      mustAddress: [],
      shouldConsider: ["S1 one"],
    },
    published: "https://github.com/acme/app/issues/7#issuecomment-1",
    needsUser: [],
  };

  it("is self-contained, escaped and the same for the same files", () => {
    const html = designPage(PAGE);
    expect(html).not.toMatch(/<script|<link|<img|@import|src=/i);
    expect(html).toContain("<title>Design: Export &lt;CSV&gt;</title>");
    expect(html).toContain("Export &lt;the&gt; book");
    expect(designPage(PAGE)).toBe(html);
  });

  it("puts the decision first: counts, ready to plan, intent, then what was decided without the user", () => {
    const html = designPage(PAGE);
    const at = (text: string): number => html.indexOf(text);
    expect(at("Ready: <code>/bdk:plan add-export</code>")).toBeGreaterThan(at('class="stats"'));
    expect(at('id="intent"')).toBeGreaterThan(at("Ready:"));
    expect(at("Decided without the user</h3>")).toBeGreaterThan(at('id="intent"'));
    expect(at('id="criteria"')).toBeGreaterThan(at("Decided without the user</h3>"));
    expect(html).toContain("<del><b>AC-2</b> Export fast.</del>");
  });

  it("says what stops the design and that /bdk:design publishes a verified one", () => {
    expect(designPage({ ...PAGE, verify: undefined })).toContain("Not ready: not verified yet.");
    expect(designPage({ ...PAGE, published: undefined })).toContain(
      "Verified, not published: <code>/bdk:design add-export</code> publishes it.",
    );
    expect(
      designPage({
        ...PAGE,
        shape: designShape("## Proposal\n"),
        verify: {
          path: "design/verify-3.md",
          verdict: "fail",
          mustAddress: ["M1 x"],
          shouldConsider: [],
        },
      }),
    ).toContain(
      "Not ready: no acceptance scenarios; no key decisions; the last verification says fail.",
    );
    expect(
      designPage({
        ...PAGE,
        split: [{ key: "core", title: "Core", design: "none", blockedBy: [] }],
      }),
    ).toContain("Ready: split into 1 sub-issue");
  });
});

describe("review page", () => {
  const round = (n: number, fields: Partial<Round> = {}): Round => ({
    n,
    report: true,
    findings: [],
    roundFile: undefined,
    e2e: undefined,
    spec: undefined,
    fixes: undefined,
    ...fields,
  });
  const PAGE: ReviewPage = {
    change: "add-export",
    issue: { title: "Export <CSV>" },
    rounds: [
      round(1, {
        findings: [
          {
            id: "f-1",
            summary: "Breaks <b>",
            sources: ["review-group"],
            file: "src/a.js",
            line: 2,
            level: "blocker",
            decision: "fix",
          },
          {
            id: "f-2",
            summary: "Could sort",
            sources: ["e2e"],
            level: "nice-to-have",
            decision: "defer",
            issue: "#9",
          },
        ],
        e2e: "Verdict: PASS",
        fixes: "done",
      }),
      round(2, {
        roundFile:
          "## Checks\n- checks/round-2.json: pass\n\n## Spec conformance\n- round-2/spec-conformance.md: verdict: pass\n\n## Gaps\n- worker p01 failed twice\n",
      }),
    ],
    result:
      "Status: done\n\n## Decisions taken without the user\n- Round 1: triage by policy.gates.review auto.\n",
    checklist: undefined,
  };

  it("is self-contained, escaped and the same for the same files", () => {
    const html = reviewPage(PAGE);
    expect(html).not.toMatch(/<script|<link|<img|@import|src=/i);
    expect(html).toContain("<title>Review: Export &lt;CSV&gt;</title>");
    expect(html).toContain("Breaks &lt;b&gt;");
    expect(reviewPage(PAGE)).toBe(html);
  });

  it("puts the decision first: counts, ready to close, then what is open, then the rounds", () => {
    const html = reviewPage(PAGE);
    const at = (text: string): number => html.indexOf(text);
    expect(at("Ready: <code>/bdk:close add-export</code>")).toBeGreaterThan(at('class="stats"'));
    expect(at('id="open"')).toBeGreaterThan(at("Ready:"));
    expect(at('id="rounds"')).toBeGreaterThan(at('id="open"'));
    expect(html).toContain('<td class="dc-defer">defer #9</td><td><code>f-2</code></td>');
    expect(html).toContain("Could sort - nice-to-have, round 1 (#9)");
    expect(html).toContain("Gaps of round 2");
    expect(html).toContain("triage by policy.gates.review auto.");
    expect(html).toContain('<details class="item" id="round-2" open>');
    expect(html).toContain('<details class="item" id="round-1">');
  });

  it("names what stops the close", () => {
    expect(closeStops({ ...PAGE, rounds: [] })).toEqual(["no review round yet"]);
    expect(
      closeStops({
        ...PAGE,
        rounds: [
          round(1, {
            report: false,
            e2e: "Verdict: BLOCKED (no product)",
            findings: [{ id: "f", summary: "s", sources: [], level: null, decision: null }],
          }),
        ],
        result: "Status: blocked\n",
      }),
    ).toEqual([
      "round 1 without a report",
      "1 finding of round 1 without a decision",
      "E2E says BLOCKED",
      "review/result.md says blocked",
    ]);
    expect(closeStops({ ...PAGE, result: undefined })).toEqual([]);
    expect(closeStops({ ...PAGE, rounds: [round(1, { spec: "fail" })] })).toEqual([
      "spec conformance says fail",
    ]);
    expect(reviewPage({ ...PAGE, result: "Status: blocked\n" })).toContain(
      "Not ready: review/result.md says blocked. <code>/bdk:auto-review add-export</code> continues the review.",
    );
  });
});
