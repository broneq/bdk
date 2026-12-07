import { describe, expect, it } from "vitest";

import { batch, statesQuery } from "../domain/github.ts";
import { formatRef, parseRef, repoOfRemote } from "../domain/ref.ts";
import { missingRelations, splitProblems } from "../domain/split.ts";
import type { PlannedSub } from "../domain/split.ts";

// The pure rules of the tracker slice: issue references, the batched GraphQL documents and the
// split rules (`docs/bdk/concepts/tracker-specs.md`).

const REPO = { owner: "acme", name: "ledger" };

describe("parseRef", () => {
  it.each([
    ["42", "acme/ledger#42"],
    ["#42", "acme/ledger#42"],
    ["other/repo#7", "other/repo#7"],
    ["https://github.com/other/repo/issues/7", "other/repo#7"],
    [" #3 ", "acme/ledger#3"],
  ])("reads %s", (text, ref) => {
    const parsed = parseRef(text, REPO);
    expect(parsed === undefined ? undefined : formatRef(parsed)).toBe(ref);
  });

  it.each(["0", "#", "acme", "a/b/c#1", "https://github.com/a/b/pull/1", "ACME-12"])(
    "refuses %s",
    (text) => {
      expect(parseRef(text, REPO)).toBeUndefined();
    },
  );
});

describe("repoOfRemote", () => {
  it.each([
    "git@github.com:acme/ledger.git",
    "https://github.com/acme/ledger.git",
    "https://github.com/acme/ledger",
    "https://token@github.com/acme/ledger.git",
    "ssh://git@github.com/acme/ledger.git",
  ])("reads %s", (url) => {
    expect(repoOfRemote(url)).toEqual(REPO);
  });

  it("refuses another host", () => {
    expect(repoOfRemote("git@gitlab.com:acme/ledger.git")).toBeUndefined();
  });
});

describe("batch", () => {
  it("makes one mutation whose fields each take their input from one variable", () => {
    expect(
      batch([
        { alias: "body", operation: "updateIssue", input: { id: "I_1", body: "b" } },
        { alias: "state", operation: "closeIssue", input: { issueId: "I_1" } },
      ]),
    ).toEqual({
      query: [
        "mutation BdkTrackerWrite($body: UpdateIssueInput!, $state: CloseIssueInput!) {",
        "  body: updateIssue(input: $body) { issue { id } }",
        "  state: closeIssue(input: $state) { issue { id state } }",
        "}",
      ].join("\n"),
      variables: { body: { id: "I_1", body: "b" }, state: { issueId: "I_1" } },
    });
  });
});

describe("statesQuery", () => {
  it("reads every issue in one query", () => {
    const { query, variables } = statesQuery([
      { ...REPO, number: 1 },
      { owner: "o", name: "r", number: 2 },
    ]);
    expect(query).toContain("i0: repository(owner: $o0, name: $r0) { issue(number: $n0)");
    expect(query).toContain("i1: repository(owner: $o1, name: $r1) { issue(number: $n1)");
    expect(variables).toEqual({ o0: "acme", r0: "ledger", n0: 1, o1: "o", r1: "r", n1: 2 });
  });
});

describe("splitProblems", () => {
  const sub = (key: string, blockedBy: string[] = [], title = key.toUpperCase()): PlannedSub => ({
    key,
    title,
    body: "",
    blockedBy,
    design: "light",
  });

  it("accepts a sound split", () => {
    expect(splitProblems([sub("a"), sub("b", ["a"]), sub("c", ["a", "b"])])).toEqual([]);
  });

  it("names every problem", () => {
    expect(
      splitProblems([
        sub("a", ["a"]),
        sub("a", [], "B"),
        sub("c", ["z"], "B"),
        sub("d", ["e"]),
        sub("e", ["d"]),
      ]),
    ).toEqual([
      "key a is used twice",
      'title "B" is used twice',
      "a is blocked by itself",
      "c is blocked by z, which no entry is",
      "blocked-by forms a cycle: d -> e -> d",
    ]);
  });

  it("refuses an empty split", () => {
    expect(splitProblems([])).toEqual(["names no sub-issue"]);
  });
});

describe("missingRelations", () => {
  it("leaves out the relations GitHub holds", () => {
    const subs = [
      { key: "a", title: "A", body: "", blockedBy: [], design: "light" as const },
      { key: "b", title: "B", body: "", blockedBy: ["a"], design: "light" as const },
      { key: "c", title: "C", body: "", blockedBy: ["a", "b"], design: "light" as const },
    ];
    const refs = new Map([
      ["a", "o/r#1"],
      ["b", "o/r#2"],
      ["c", "o/r#3"],
    ]);
    const held = [
      {
        id: "I_2",
        ref: "o/r#2",
        title: "B",
        state: "open" as const,
        url: "",
        blockedBy: ["o/r#1"],
      },
    ];
    expect(missingRelations(subs, refs, held)).toEqual([
      { blocked: "c", blocker: "a" },
      { blocked: "c", blocker: "b" },
    ]);
  });
});
