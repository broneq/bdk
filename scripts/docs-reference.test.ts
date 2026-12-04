import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { committedPages, drift, writePages } from "./docs-reference/files.ts";
import { loadModel } from "./docs-reference/model.ts";
import { GENERATED, renderReference } from "./docs-reference/render.ts";

// Reference drift fails pnpm check (ADR-0026).

describe("the generated Reference", () => {
  it("matches what pnpm docs:reference generates from the plugin sources", async () => {
    const generated = renderReference(await loadModel());
    const stale = drift(generated, committedPages(join(import.meta.dirname, "../docs")));
    expect(
      stale.map((path) => `docs/${path}`),
      "These Reference pages differ from the plugin sources. Run `pnpm docs:reference` and commit the result.",
    ).toEqual([]);
  });
});

describe("drift", () => {
  it("names a page that is missing, different or no longer generated", () => {
    const generated = new Map([
      ["a.md", "A"],
      ["b.md", "B"],
    ]);
    const committed = new Map([
      ["b.md", "old"],
      ["c.md", "C"],
    ]);
    expect(drift(generated, committed)).toEqual(["a.md", "b.md", "c.md"]);
  });

  it("writes changed pages, removes stale generated ones and keeps hand-written pages", () => {
    const dir = mkdtempSync(join(tmpdir(), "reference-"));
    const page = (text: string): string => `${GENERATED} from x. -->\n\n${text}`;
    try {
      mkdirSync(join(dir, "kit"));
      writeFileSync(join(dir, "kit", "index.md"), "# Hand-written");
      writeFileSync(join(dir, "kit", "gone.md"), page("old"));
      writePages(dir, new Map([["kit/reference.md", page("new")]]));
      expect(committedPages(dir)).toEqual(new Map([["kit/reference.md", page("new")]]));
      expect(readFileSync(join(dir, "kit", "index.md"), "utf8")).toBe("# Hand-written");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
