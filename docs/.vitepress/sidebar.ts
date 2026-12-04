import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { OFF_SITE } from "./repo-links.ts";
import type { PageGroup, PluginSite } from "./site.ts";

export interface SidebarLink {
  text: string;
  link: string;
}

export interface SidebarSection {
  text: string;
  items: SidebarLink[];
}

/** The plain text of a page's first level-one heading, up to its first " - ". */
function titleOf(path: string): string {
  const heading = /^# (.+)$/m.exec(readFileSync(path, "utf8"))?.[1];
  // Headings read "<title> - <summary>"; the sidebar shows the title, as plain text.
  const title = heading?.split(" - ")[0]?.replaceAll("`", "").trim();
  if (!title) {
    throw new Error(`${path} has no "# " heading to title its sidebar entry`);
  }
  return title;
}

/** Sidebar entries for a group, in its declared order. */
export function declaredItems(docsDir: string, group: PageGroup): SidebarLink[] {
  return group.pages.map((page) => ({
    text: group.titles?.[page] ?? titleOf(join(docsDir, group.dir, `${page}.md`)),
    link: page === "index" ? `/${group.dir}/` : `/${group.dir}/${page}`,
  }));
}

/** One sidebar per plugin, shown on the pages under `/<plugin>/`. */
export function sidebar(
  docsDir: string,
  plugins: readonly PluginSite[],
): Record<string, SidebarSection[]> {
  return Object.fromEntries(
    plugins.map((plugin) => [
      `/${plugin.name}/`,
      plugin.groups.map((group) => ({ text: group.text, items: declaredItems(docsDir, group) })),
    ]),
  );
}

/** Every page the site publishes: the Markdown under `docs/` but the home page and off-site directories. */
function sitePages(docsDir: string): string[] {
  return readdirSync(docsDir, { recursive: true, encoding: "utf8" })
    .map((file) => file.split("\\").join("/"))
    .filter(
      (file) =>
        file.endsWith(".md") &&
        file !== "index.md" &&
        !file.split("/").some((part) => part.startsWith(".") || part === "node_modules") &&
        !OFF_SITE.some((dir) => file.startsWith(`${dir}/`)),
    )
    .map((file) => file.slice(0, -".md".length));
}

/**
 * Problems between the plugins' sidebars and the files: a published page that no sidebar
 * lists, and a listed page without a file.
 */
export function unlistedPages(docsDir: string, plugins: readonly PluginSite[]): string[] {
  const groups = plugins.flatMap((plugin) => plugin.groups);
  const listed = new Set(
    groups.flatMap((group) => group.pages.map((page) => `${group.dir}/${page}`)),
  );
  const onDisk = new Set(sitePages(docsDir));
  return [
    ...[...onDisk]
      .filter((page) => !listed.has(page))
      .map(
        (page) => `docs/${page}.md is in no sidebar: list it in site.ts or move it off the site`,
      ),
    ...groups.flatMap((group) =>
      group.pages
        .filter((page) => !onDisk.has(`${group.dir}/${page}`))
        .map(
          (page) =>
            `the ${group.text} sidebar lists docs/${group.dir}/${page}.md, which does not exist`,
        ),
    ),
  ].sort();
}
