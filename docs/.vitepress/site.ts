// The layout of the site: one section of pages per plugin, in the order the home page and the
// nav list them. Plain data, so both the config (Node) and the theme (browser) read it.

/** A sidebar group of a plugin: its directory under `docs/` and its pages in reading order. */
export interface PageGroup {
  readonly text: string;
  readonly dir: string;
  /** Page paths under `dir` without `.md`; `index` is the group's landing page. */
  readonly pages: readonly string[];
  /** Sidebar titles that replace a page's own, by page. */
  readonly titles?: Readonly<Record<string, string>>;
}

/** A plugin's part of the site: `docs/<name>/`, its sidebar groups and its landing page. */
export interface PluginSite {
  readonly name: string;
  readonly groups: readonly PageGroup[];
  /** The route the nav and the home page open, under the site base. */
  readonly home: string;
}

/** A plugin with one hand-written overview (`index.md`) and one generated `reference.md`. */
function small(name: string): PluginSite {
  // The group already names the plugin, so its overview reads "Overview", not the name again.
  return {
    name,
    groups: [
      { text: name, dir: name, pages: ["index", "reference"], titles: { index: "Overview" } },
    ],
    home: `/${name}/`,
  };
}

/**
 * Every plugin of the site. The order of the pages is a choice, so it is declared here;
 * `unlistedPages` fails `pnpm check` when a page and this list disagree.
 */
export const PLUGINS: readonly PluginSite[] = [
  {
    name: "bdk",
    home: "/bdk/guide/",
    groups: [
      {
        text: "Guide",
        dir: "bdk/guide",
        pages: [
          "index",
          "install",
          "first-run",
          "workflow",
          "configuration",
          "footprint",
          "diagnostics",
        ],
      },
      {
        text: "Concepts",
        dir: "bdk/concepts",
        pages: [
          "workflow",
          "stages",
          "openspec-changes",
          "tracker-specs",
          "orchestrators",
          "agents",
          "run-state",
          "findings",
          "gates-and-budgets",
          "e2e",
          "rules",
          "architecture-docs",
          "cli-config-hooks",
          "glossary",
        ],
      },
      {
        text: "Reference",
        dir: "bdk/reference",
        pages: ["index", "skills", "agents", "cli", "settings", "rules", "hooks"],
      },
    ],
  },
  small("bdk-craft"),
  small("bdk-explain"),
  small("bdk-skill-kit"),
  small("git-identity"),
];

/** The eyebrow above a page's title, and whether its chapters are numbered. */
export interface Section {
  readonly label: string;
  readonly numbered: boolean;
}

/**
 * The section of a page by its path under `docs/` (`bdk/guide/install.md`): the plugin, and
 * for `bdk` the part of it. Reference pages are not numbered; the home page has no section.
 */
export function sectionOf(relativePath: string): Section | undefined {
  const [plugin = "", part = ""] = relativePath.split("/");
  if (!PLUGINS.some((site) => site.name === plugin) || part === "") {
    return undefined;
  }
  const kind = part.replace(/\.md$/, "");
  return {
    label: kind === "index" ? plugin : `${plugin} ${kind}`,
    numbered: kind !== "reference",
  };
}
