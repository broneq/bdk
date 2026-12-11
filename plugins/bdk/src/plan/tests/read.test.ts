import { describe, expect, it } from "vitest";

import { readDeleted, readTitle } from "../domain/part.ts";
import { shapePlan } from "../use-cases/read.ts";

// The plan shape other slices read (#551): titles, deleted files, patterns as written and waves.

const part = (id: string, deps: string, body: string): string =>
  `---\nid: "${id}"\ndepends-on: [${deps}]\nfiles:\n  - src/${id}.js\n  - src/old.js\n---\n\n# Part ${id}: Title of ${id}\n\n${body}`;

describe("shapePlan", () => {
  it("gives each part its title, files, patterns and wave, and the issue's names", () => {
    const shape = shapePlan(
      [
        {
          id: "02",
          text: part(
            "02",
            '"01"',
            "## Acceptance scenarios\n\n- Scenario: Two\n\n## Pattern\n\n- New: none fits\n\n## Tasks\n\n1. Delete `src/old.js`\n2. Build\n   - Verified by: Scenario: Two; t.js\n",
          ),
        },
        {
          id: "01",
          text: part("01", "", "## Acceptance scenarios\n\n- AC-1: one\n\n## Tasks\n\n1. Build\n"),
        },
      ],
      "## Proposal\n\n### Acceptance\n\n- AC-1: one\n\n## Acceptance scenarios\n\n### Two\n",
    );
    expect(shape.parts.map((each) => [each.id, each.title, each.wave])).toEqual([
      ["01", "Title of 01", 1],
      ["02", "Title of 02", 2],
    ]);
    expect(shape.parts[1]).toMatchObject({
      deleted: ["src/old.js"],
      scenarios: ["Two"],
      verifiedBy: ["Scenario: Two; t.js"],
      patterns: [{ item: "New: none fits", pattern: { kind: "new" } }],
    });
    expect(shape.parts[0]?.acs).toEqual(["AC-1"]);
    expect(shape.waves).toEqual([
      { wave: 1, parts: ["01"] },
      { wave: 2, parts: ["02"] },
    ]);
    expect(shape.issue).toEqual({ scenarios: ["Two"], acs: ["AC-1"] });
  });

  it("leaves a part of a cycle without a wave", () => {
    const shape = shapePlan([
      { id: "01", text: part("01", '"02"', "## Tasks\n\n1. a\n") },
      { id: "02", text: part("02", '"01"', "## Tasks\n\n1. b\n") },
    ]);
    expect(shape.parts.map((each) => each.wave)).toEqual([null, null]);
    expect(shape.waves).toEqual([]);
    expect(shape.issue).toBeNull();
  });
});

describe("readTitle and readDeleted", () => {
  it("strips the Part NN: prefix", () => {
    expect(readTitle("---\n---\n# Part 03: Reports\n")).toBe("Reports");
    expect(readTitle("no heading")).toBe("");
  });

  it("takes only a Delete task naming a file of the part", () => {
    const text =
      "## Tasks\n\n1. Delete src/a.js\n2. Delete `src/b.js`: unused\n3. Remove the flag from src/c.js\n4. Delete src/d.js\n";
    expect(readDeleted(text, ["src/a.js", "src/b.js", "src/c.js"])).toEqual([
      "src/a.js",
      "src/b.js",
    ]);
  });
});
