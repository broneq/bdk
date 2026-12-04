import { describe, expect, it } from "vitest";

import { matchesGlob } from "../index.ts";

describe("matchesGlob", () => {
  it("matches globstars, single stars and braces", () => {
    expect(matchesGlob("src/a/b.ts", "src/**/*.ts")).toBe(true);
    expect(matchesGlob("src/b.ts", "src/*.ts")).toBe(true);
    expect(matchesGlob("src/a/b.ts", "src/*.ts")).toBe(false);
    expect(matchesGlob("lib/b.js", "{src,lib}/*.{ts,js}")).toBe(true);
  });

  it("matches dot files and dot directories with * and **", () => {
    expect(matchesGlob("src/.config/x.ts", "src/**")).toBe(true);
    expect(matchesGlob(".github/workflows/pr.yml", "**/*.yml")).toBe(true);
    expect(matchesGlob("docs/.vitepress", "docs/*")).toBe(true);
  });
});
