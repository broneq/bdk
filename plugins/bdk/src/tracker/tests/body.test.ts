import { describe, expect, it } from "vitest";

import { acceptance, bodyProblems, changedAcs, loggedAcs } from "../domain/body.ts";

// The issue body format and the AC changes `bdk tracker check` reports
// (`docs/bdk/concepts/tracker-specs.md`, "Checking the body").

const BODY = [
  "## Proposal",
  "Export the ledger as CSV.",
  "",
  "### Acceptance",
  "- AC-1 The export holds every entry of the range.",
  "- AC-2 An empty range gives a header row only.",
  "",
  "## Acceptance scenarios",
  "",
  "### Empty range",
  "- GIVEN a ledger",
  "- WHEN the user exports an empty range",
  "- THEN the file holds the header row only",
  "",
  "## Key decisions",
  "- Comma as separator.",
  "",
].join("\n");

const UX = [
  "## User experience",
  "",
  "### Export dialog",
  "- Loading: a spinner on the Export button.",
  "",
  "",
].join("\n");

const edit = (from: string, to: string): string => BODY.replace(from, to);

describe("bodyProblems", () => {
  it("passes a body in the format", () => {
    expect(bodyProblems(BODY)).toEqual([]);
  });

  it.each([
    ["None.", "None."],
    ["Split into sub-issues.", "Split into sub-issues."],
  ])("passes scenarios that read %s", (_, text) => {
    const body = BODY.replace(
      /## Acceptance scenarios[\s\S]*?## Key/,
      `## Acceptance scenarios\n${text}\n\n## Key`,
    );
    expect(bodyProblems(body)).toEqual([]);
  });

  it("passes a ## User experience section between the proposal and the scenarios", () => {
    expect(bodyProblems(edit("## Acceptance scenarios", `${UX}## Acceptance scenarios`))).toEqual(
      [],
    );
  });

  it("ignores headings inside a fenced block", () => {
    expect(bodyProblems(edit("Export the ledger as CSV.", "```\n## Proposal\n```"))).toEqual([]);
  });

  it.each([
    ["no proposal", BODY.replace("## Proposal", "## Idea"), "no ## Proposal heading"],
    [
      "a heading twice",
      `${BODY}\n## Key decisions\n- More.\n`,
      "the ## Key decisions heading twice",
    ],
    [
      "headings out of order",
      BODY.replace("## Key decisions\n- Comma as separator.\n", "").replace(
        "## Acceptance scenarios",
        "## Key decisions\n- Comma.\n\n## Acceptance scenarios",
      ),
      "the level-2 headings are out of order: ## Proposal, ## User experience, ## Acceptance scenarios, ## Key decisions",
    ],
    [
      "user experience after the scenarios",
      edit("## Key decisions", "## User experience\n- Flow.\n\n## Key decisions"),
      "the level-2 headings are out of order: ## Proposal, ## User experience, ## Acceptance scenarios, ## Key decisions",
    ],
    [
      "user experience twice",
      edit("## Acceptance scenarios", UX + UX + "## Acceptance scenarios"),
      "the ## User experience heading twice",
    ],
    ["a bullet without an id", edit("- AC-2 An", "- An"), "line 6: a bullet without its AC-<n> id"],
    ["an id twice", edit("- AC-2 An", "- AC-1 An"), "AC-1 twice"],
    ["no WHEN", edit("- WHEN the user", "- the user"), "no WHEN line"],
    ["no THEN", edit("- THEN the file", "- the file"), "no THEN line"],
    [
      "THEN before WHEN",
      edit(
        "- WHEN the user exports an empty range\n- THEN the file holds the header row only",
        "- THEN the file holds the header row only\n- WHEN the user exports an empty range",
      ),
      "its THEN comes before its WHEN",
    ],
    [
      "prose instead of scenarios",
      BODY.replace(
        /## Acceptance scenarios[\s\S]*?## Key/,
        "## Acceptance scenarios\nLater.\n\n## Key",
      ),
      "holds no ### scenario, and is not `None.` or `Split into sub-issues.`",
    ],
    [
      "a scenario twice",
      edit("## Key decisions", "### Empty range\n- WHEN x\n- THEN y\n\n## Key decisions"),
      "a second scenario with this name",
    ],
  ])("reports %s", (_, body, message) => {
    expect(bodyProblems(body).map((problem) => problem.message)).toEqual([message]);
  });
});

describe("acceptance", () => {
  it("reads the AC bullets, a struck one included", () => {
    expect(acceptance(edit("- AC-2 An", "- ~~AC-2 An")).map((ac) => ac.id)).toEqual([
      "AC-1",
      "AC-2",
    ]);
  });
});

describe("loggedAcs", () => {
  const log = [
    "# Scope log",
    "## SL-1",
    "- AC: AC-1",
    "- By: user",
    "## SL-2",
    "- AC: AC-2, AC-3",
    "- By: user",
    "## SL-3",
    "- AC: AC-4",
    "- By: needs-user",
    "",
  ].join("\n");

  it("takes the user's entries after the approved one", () => {
    expect([...loggedAcs(log, 1)]).toEqual(["AC-2", "AC-3"]);
    expect([...loggedAcs(log, 0)]).toEqual(["AC-1", "AC-2", "AC-3"]);
    expect([...loggedAcs(log, 2)]).toEqual([]);
  });
});

describe("changedAcs", () => {
  it("reports a changed, a new and a removed AC, and whether a scope-log entry names it", () => {
    const now = edit("every entry", "every entry and its currency")
      .replace("- AC-2 An empty range gives a header row only.\n", "")
      .replace(
        "\n\n## Acceptance scenarios",
        "\n- AC-3 Dates are ISO 8601.\n\n## Acceptance scenarios",
      );
    expect(changedAcs(BODY, now, new Set(["AC-3"]))).toEqual([
      {
        id: "AC-1",
        before: "AC-1 The export holds every entry of the range.",
        after: "AC-1 The export holds every entry and its currency of the range.",
        logged: false,
      },
      {
        id: "AC-2",
        before: "AC-2 An empty range gives a header row only.",
        after: null,
        logged: false,
      },
      { id: "AC-3", before: null, after: "AC-3 Dates are ISO 8601.", logged: true },
    ]);
  });

  it("reports nothing against a base without ACs or for a whitespace edit", () => {
    expect(changedAcs("## Proposal\nIdea.\n", BODY, new Set())).toEqual([]);
    expect(changedAcs(BODY, edit("every entry", "every   entry"), new Set())).toEqual([]);
  });
});
