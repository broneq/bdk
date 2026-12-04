// Module maps and an in-memory project for the arch slice tests (ADR-0028).

import type { Entry, Files } from "../../shared/fs/index.ts";
import type { ArchDeps } from "../use-cases/deps.ts";

export const ROOT = "/work/app";

/** One container, two modules; labels with characters Mermaid would read. */
export const MAP = `system:
  id: shop
  name: Shop
  description: Sells things
people:
  - id: buyer
    name: Buyer
    description: Buys things
    uses: [{to: web, label: buys with}]
externals:
  - id: pay-co
    name: Pay & Co
    description: Takes payments
    uses: [{to: web, label: webhooks}]
containers:
  - id: web
    name: Web
    technology: Next.js
    description: The shop
    uses: [{to: pay-co, label: 'charges via "API"'}]
modules:
  - id: cart
    path: src/cart
    responsibility: Holds the cart
  - id: checkout
    path: src/checkout/
    responsibility: Takes the order
    uses: [{to: cart, label: reads the cart}]
`;

/** Two containers, a module in each. */
export const SHOP = `system: {id: shop, name: Shop, description: d}
containers:
  - {id: web, name: Web, description: d, uses: [api]}
  - {id: api, name: API, description: d}
modules:
  - {id: ui, path: web/src/ui, container: web, responsibility: r}
  - {id: orders, path: api/src/orders, container: api, responsibility: r}
`;

/** An architecture doc holding the map. */
export function doc(yaml: string): string {
  const body = yaml.endsWith("\n") ? yaml : `${yaml}\n`;
  return `# Architecture\n\n\`\`\`yaml bdk-architecture\n${body}\`\`\`\n`;
}

/** A file system of `path -> text`; directories are implied by the paths, `<dir>/` alone makes one. */
export function memory(initial: Record<string, string>): Files & {
  readonly data: Map<string, string>;
} {
  const data = new Map(Object.entries(initial));
  return {
    data,
    readText: (path) => (path.endsWith("/") ? undefined : data.get(path)),
    list(dir) {
      const entries = new Map<string, Entry>();
      for (const path of data.keys()) {
        if (!path.startsWith(`${dir}/`)) continue;
        const [name = "", ...rest] = path.slice(dir.length + 1).split("/");
        if (name === "") continue;
        entries.set(name, { name, dir: rest.length > 0 });
      }
      const known = [...data.keys()].some((path) => path.startsWith(`${dir}/`));
      if (!known) return undefined;
      return [...entries.values()].sort((a, b) => (a.name < b.name ? -1 : 1));
    },
    writeText: (path, text) => data.set(path, text),
    appendText: (path, text) => data.set(path, (data.get(path) ?? "") + text),
  };
}

/** A configured project at `ROOT` holding the given files, relative to it. */
export function project(tree: Record<string, string>): ArchDeps & {
  readonly files: ReturnType<typeof memory>;
} {
  const files = memory({
    [`${ROOT}/.bdk/settings.yaml`]: "",
    [`${ROOT}/openspec/config.yaml`]: "schema: bdk\n",
    ...Object.fromEntries(Object.entries(tree).map(([path, text]) => [`${ROOT}/${path}`, text])),
  });
  return { files, cwd: ROOT, home: "/home/me", env: {} };
}
