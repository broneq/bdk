import { describe, expect, it } from "vitest";

import { formatPlan, parsePublication, wavesDiagram } from "../domain/publication.ts";

// The waves diagram of the `BDK plan` comment (#551): GitHub draws it, a rebuild ignores it.

const PARTS = [
  { id: "01", title: "Book format", dependsOn: [] },
  { id: "02", title: 'Accounts and "transfers"', dependsOn: ["01"] },
  { id: "03", title: "A title far longer than forty characters in all", dependsOn: ["01", "02"] },
];
const WAVES = [
  { wave: 1, parts: ["01"] },
  { wave: 2, parts: ["02"] },
  { wave: 3, parts: ["03"] },
];

describe("wavesDiagram", () => {
  it("draws a box per wave and an edge per dependency, labels escaped and cut at 40", () => {
    expect(wavesDiagram(WAVES, PARTS)).toBe(
      [
        "```mermaid",
        "flowchart TB",
        '  subgraph w1["Wave 1"]',
        '    p01["01 Book format"]',
        "  end",
        '  subgraph w2["Wave 2"]',
        '    p02["02 Accounts and #quot;transfers#quot;"]',
        "  end",
        '  subgraph w3["Wave 3"]',
        '    p03["03 A title far longer than forty charac…"]',
        "  end",
        "  p01 --> p02",
        "  p01 --> p03",
        "  p02 --> p03",
        "```",
        "",
      ].join("\n"),
    );
  });

  it("is empty without a wave", () => {
    expect(wavesDiagram([], PARTS)).toBe("");
  });

  it("stays out of the files a run rebuilds from the comment", () => {
    const files = [{ path: "plan/parts/01.md", text: "# Part 01\n" }];
    const body = formatPlan("0123456789abcdef", files, wavesDiagram(WAVES, PARTS));
    expect(body).toContain("**Waves**\n\n```mermaid\n");
    expect(body.indexOf("```mermaid")).toBeLessThan(body.indexOf("<!-- bdk:file"));
    expect(parsePublication(body)).toEqual({ kind: "plan", issue: "0123456789abcdef", files });
  });
});
