import { join } from "node:path";
import { defineConfig } from "vitepress";
import { mermaidFence } from "./mermaid.ts";
import { pageTitle } from "./page-title.ts";
import { OFF_SITE, repoLinks } from "./repo-links.ts";
import { sidebar } from "./sidebar.ts";
import { PLUGINS } from "./site.ts";

const docsDir = join(import.meta.dirname, "..");

export default defineConfig({
  title: "BDK",
  description: "Broneq Dev Kit - Claude Code plugins with reusable dev workflows",
  // GitHub Pages serves the site at https://broneq.github.io/bdk/.
  base: "/bdk/",
  cleanUrls: true,
  // ADRs, agent notes and the draft 1 archive stay in the repository, off the site; repoLinks
  // points links into them to GitHub.
  srcExclude: OFF_SITE.map((dir) => `${dir}/**`),
  head: [
    ["link", { rel: "icon", href: "/bdk/favicon.svg", type: "image/svg+xml" }],
    ["link", { rel: "icon", href: "/bdk/favicon.ico", sizes: "32x32" }],
    ["link", { rel: "apple-touch-icon", href: "/bdk/apple-touch-icon.png" }],
    ["meta", { name: "theme-color", content: "#0F1115" }],
  ],
  markdown: {
    // Code blocks are dark ink in both themes, as in the design system's articles.
    theme: "github-dark",
    config: (md) => {
      md.use(pageTitle);
      md.use(repoLinks, docsDir);
      md.use(mermaidFence);
    },
  },
  vite: {
    // Mermaid's diagram chunks (elk, cytoscape, mermaid.core) pass 500 kB. They load only on
    // pages with a diagram, after the page renders.
    build: { chunkSizeWarningLimit: 2000 },
  },
  themeConfig: {
    nav: [
      // The Plugins menu marks the current plugin; this shortcut never shows as active.
      { text: "Get started", link: "/bdk/guide/", activeMatch: "^$" },
      {
        text: "Plugins",
        items: PLUGINS.map((plugin) => ({
          text: plugin.name,
          link: plugin.home,
          activeMatch: `^/${plugin.name}/`,
        })),
      },
    ],
    sidebar: sidebar(docsDir, PLUGINS),
    search: { provider: "local" },
    outline: [2, 3],
    socialLinks: [{ icon: "github", link: "https://github.com/broneq/bdk" }],
  },
});
