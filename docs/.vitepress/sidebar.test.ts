import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { declaredItems, sidebar, unlistedPages } from "./sidebar.ts";
import { type PageGroup, PLUGINS, type PluginSite } from "./site.ts";

function docsDir(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "bdk-sidebar-"));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(join(root, path, ".."), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return root;
}

const group: PageGroup = { text: "kit", dir: "kit", pages: ["index", "b"] };
const kit: PluginSite = { name: "kit", home: "/kit/", groups: [group] };

describe("declaredItems", () => {
  it("lists a group in its declared order, the index as the group root, titled before ' - '", () => {
    const root = docsDir({
      "kit/b.md": "# B `code` - second\n",
      "kit/index.md": "# Kit - start\n",
    });

    expect(declaredItems(root, group)).toEqual([
      { text: "Kit", link: "/kit/" },
      { text: "B code", link: "/kit/b" },
    ]);
  });

  it("takes a declared title over the page's own", () => {
    const root = docsDir({ "kit/index.md": "# Kit - start\n", "kit/b.md": "# B\n" });

    expect(declaredItems(root, { ...group, titles: { index: "Overview" } })[0]).toEqual({
      text: "Overview",
      link: "/kit/",
    });
  });

  it("fails with the file path when a page has no level-one heading", () => {
    const root = docsDir({ "kit/index.md": "## Only a subheading\n", "kit/b.md": "# B\n" });

    expect(() => declaredItems(root, group)).toThrow(
      `${join(root, "kit", "index.md")} has no "# " heading`,
    );
  });
});

describe("unlistedPages", () => {
  it("names a published page no sidebar lists and a listed page without a file", () => {
    const root = docsDir({
      "index.md": "# Home\n",
      "kit/index.md": "# Kit\n",
      "kit/deep/page.md": "# Deep\n",
      "stray.md": "# Stray\n",
      "adr/0001-x.md": "# ADR\n",
      "agents/notes.md": "# Notes\n",
      ".vitepress/theme/README.md": "# Theme\n",
    });

    expect(unlistedPages(root, [kit])).toEqual([
      "docs/kit/deep/page.md is in no sidebar: list it in site.ts or move it off the site",
      "docs/stray.md is in no sidebar: list it in site.ts or move it off the site",
      "the kit sidebar lists docs/kit/b.md, which does not exist",
    ]);
  });

  it("lists every published page of this site, and only those", () => {
    expect(unlistedPages(join(import.meta.dirname, ".."), PLUGINS)).toEqual([]);
  });
});

describe("sidebar", () => {
  it("gives every plugin its own sidebar; bdk's reads Guide, Concepts, Reference", () => {
    const bars = sidebar(join(import.meta.dirname, ".."), PLUGINS);

    expect(Object.keys(bars)).toEqual(PLUGINS.map((plugin) => `/${plugin.name}/`));
    expect(bars["/bdk/"]?.map((group) => group.text)).toEqual(["Guide", "Concepts", "Reference"]);
  });
});
