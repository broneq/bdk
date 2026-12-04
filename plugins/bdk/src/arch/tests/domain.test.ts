import { describe, expect, it } from "vitest";

import { belongs, isExcluded, matchesSegment, sourcesOf } from "../domain/coverage.ts";
import {
  containersDiagram,
  contextDiagram,
  moduleDiagrams,
  readRegions,
  regionTexts,
  writeRegions,
} from "../domain/diagrams.ts";
import { mapBlocks, readMap } from "../domain/map.ts";
import type { ModuleMap } from "../domain/map.ts";
import { doc, MAP, SHOP } from "./fixtures.ts";

// The module map of the architecture doc and the diagrams generated from it (ADR-0028).

function ok(text: string): ModuleMap {
  const read = readMap(text);
  if (read.status !== "ok") throw new Error(JSON.stringify(read));
  return read.map;
}

function faults(yaml: string): readonly string[] {
  const read = readMap(doc(yaml));
  return read.status === "invalid" ? read.faults : [];
}

describe("mapBlocks", () => {
  it("finds only the yaml bdk-architecture block and skips other fences", () => {
    const text = [
      "# A",
      "```yaml",
      "other: 1",
      "```",
      "````yaml   bdk-architecture",
      "a: 1",
      "```",
      "b: 2",
      "````",
      "~~~mermaid",
      "```yaml bdk-architecture",
      "~~~",
    ].join("\n");
    expect(mapBlocks(text)).toEqual(["a: 1\n```\nb: 2\n"]);
  });
});

describe("readMap", () => {
  it("reads the map, filling the container of a module from the only container", () => {
    const map = ok(doc(MAP));
    expect(map.system).toEqual({
      id: "shop",
      name: "Shop",
      description: "Sells things",
      uses: [],
    });
    expect(map.modules.map((each) => [each.id, each.path, each.container])).toEqual([
      ["cart", "src/cart", "web"],
      ["checkout", "src/checkout", "web"],
    ]);
    expect(map.modules[1]?.uses).toEqual([{ to: "cart", label: "reads the cart" }]);
    expect(map.sources).toBeNull();
  });

  it("says no-map for a doc without the block", () => {
    expect(readMap("# Architecture\n")).toEqual({ status: "no-map" });
  });

  it("reports two blocks, bad YAML and schema faults", () => {
    expect(readMap(`${doc(MAP)}${doc(MAP)}`)).toEqual({
      status: "invalid",
      faults: ["the doc holds 2 yaml bdk-architecture blocks; keep one"],
    });
    expect(faults("system: [")[0]).toMatch(/^the map is no valid YAML/);
    expect(faults("system: {id: Shop, name: S, description: d}\nextra: 1")).toEqual([
      "system.id: must be kebab-case (a-z, 0-9, -)",
      'Unrecognized key: "extra"',
    ]);
    expect(
      faults(
        "system: {id: s, name: S, description: d}\nmodules:\n  - {id: a, path: ../a, responsibility: r}\nsources: ['src/**']",
      ),
    ).toEqual([
      "modules.0.path: must be a path relative to the project root, without . or ..",
      "sources.0: takes one directory level per segment; ** is not allowed",
    ]);
  });

  it("reports duplicate ids, unknown and wrong targets, and overlapping module paths", () => {
    const yaml = `system: {id: shop, name: Shop, description: d, uses: [stripe]}
people:
  - {id: buyer, name: Buyer, description: d, uses: [shop, ghost]}
externals:
  - {id: stripe, name: Stripe, description: d, uses: [buyer]}
containers:
  - {id: web, name: Web, description: d, uses: [buyer]}
  - {id: api, name: API, description: d}
modules:
  - {id: a, path: src/a, container: web, responsibility: r, uses: [b, nope]}
  - {id: b, path: src/a/b, container: api, responsibility: r}
  - {id: web, path: src/c, responsibility: r}
`;
    expect(faults(yaml)).toEqual([
      "module web names no container; the map lists several",
      "id web is used twice",
      "system shop uses stripe, an external; with containers listed, a container uses it instead",
      "person buyer uses shop, a system; it may use only a container or an external",
      "person buyer uses ghost, which the map does not list",
      "external stripe uses buyer, a person; it may use only a container",
      "container web uses buyer, a person; it may use only a container or an external",
      "module a uses b of another container; draw that as a use between containers",
      "module a uses nope, which is no module of the map",
      "modules a and b overlap: src/a and src/a/b",
    ]);
  });

  it("rejects a container on a module when the map lists none", () => {
    expect(
      faults(
        "system: {id: s, name: S, description: d}\nmodules:\n  - {id: a, path: src/a, container: web, responsibility: r}",
      ),
    ).toEqual(["module a names container web, but the map lists no container"]);
  });
});

describe("diagrams", () => {
  const map = ok(doc(MAP));

  it("draws level 1 with ELK, the system as one box and container uses lifted to it", () => {
    expect(contextDiagram(map)).toBe(`\`\`\`mermaid
---
config:
  layout: elk
---
flowchart TB
  n_buyer["Buyer<br/>[Person]"]:::person
  n_shop["Shop<br/>[Software system]"]:::system
  n_pay_co["Pay #amp; Co<br/>[External system]"]:::ext
  n_buyer -->|"buys with"| n_shop
  n_shop -->|"charges via #quot;API#quot;"| n_pay_co
  n_pay_co -->|"webhooks"| n_shop
  classDef person fill:#5f4b8b,stroke:#9b8bc4,color:#ffffff
  classDef system fill:#3b6ea5,stroke:#7fa8d0,color:#ffffff
  classDef ext fill:#5a6472,stroke:#98a2b3,color:#ffffff
\`\`\``);
  });

  it("draws level 2 with the containers inside a dashed transparent system boundary", () => {
    expect(containersDiagram(map)).toBe(`\`\`\`mermaid
---
config:
  layout: elk
---
flowchart TB
  n_buyer["Buyer<br/>[Person]"]:::person
  subgraph b_shop["Shop"]
    n_web["Web<br/>[Container: Next.js]"]:::system
  end
  n_pay_co["Pay #amp; Co<br/>[External system]"]:::ext
  n_buyer -->|"buys with"| n_web
  n_web -->|"charges via #quot;API#quot;"| n_pay_co
  n_pay_co -->|"webhooks"| n_web
  classDef person fill:#5f4b8b,stroke:#9b8bc4,color:#ffffff
  classDef system fill:#3b6ea5,stroke:#7fa8d0,color:#ffffff
  classDef ext fill:#5a6472,stroke:#98a2b3,color:#ffffff
  style b_shop fill:transparent,stroke:#8b93a1,stroke-dasharray:4 3
\`\`\``);
  });

  it("draws the module map inside the container, and nothing for level 2 without containers", () => {
    expect(moduleDiagrams(map)).toEqual([
      `\`\`\`mermaid
---
config:
  layout: elk
---
flowchart TB
  subgraph b_web["Web"]
    n_cart["cart<br/>src/cart"]:::system
    n_checkout["checkout<br/>src/checkout"]:::system
  end
  n_checkout -->|"reads the cart"| n_cart
  classDef system fill:#3b6ea5,stroke:#7fa8d0,color:#ffffff
  style b_web fill:transparent,stroke:#8b93a1,stroke-dasharray:4 3
\`\`\``,
    ]);
    const bare = ok(
      doc(
        "system: {id: s, name: S, description: d}\nmodules:\n  - {id: a, path: a, responsibility: r}",
      ),
    );
    expect(containersDiagram(bare)).toBeNull();
    expect(regionTexts(bare).containers).toBe("");
    expect(moduleDiagrams(bare)[0]).toContain('subgraph b_s["S"]');
  });

  it("draws one module diagram per container, framed by the container", () => {
    const two = ok(doc(SHOP));
    const [web, api] = moduleDiagrams(two);
    expect(web).toContain('subgraph b_web["Web"]');
    expect(api).toContain('subgraph b_api["API"]');
    expect(regionTexts(two).modules).toBe(`\n${web ?? ""}\n\n${api ?? ""}\n`);
  });
});

describe("regions", () => {
  const texts = { context: "\nA\n", containers: "", modules: "\nC\n" };

  it("appends the missing regions with content under their headings", () => {
    const { doc: text, changes } = writeRegions("# Architecture", texts);
    expect(text).toBe(`# Architecture

## System context

<!-- bdk-arch:context - generated by bdk arch render from the module map; do not edit -->
A
<!-- /bdk-arch:context -->

## Modules

<!-- bdk-arch:modules - generated by bdk arch render from the module map; do not edit -->
C
<!-- /bdk-arch:modules -->
`);
    expect(changes).toEqual({ context: "added", containers: "unchanged", modules: "added" });
    expect(readRegions(text)).toEqual({ context: "\nA\n", containers: null, modules: "\nC\n" });
  });

  it("rewrites a region in place, wherever the doc keeps it, and leaves the rest", () => {
    const before =
      "intro\n<!-- bdk-arch:modules -->\nold\n<!-- /bdk-arch:modules -->\nafter\n<!-- bdk-arch:context -->\nA\n<!-- /bdk-arch:context -->\n";
    const { doc: text, changes } = writeRegions(before, texts);
    expect(text).toBe(
      "intro\n<!-- bdk-arch:modules -->\nC\n<!-- /bdk-arch:modules -->\nafter\n<!-- bdk-arch:context -->\nA\n<!-- /bdk-arch:context -->\n",
    );
    expect(changes).toEqual({ context: "unchanged", containers: "unchanged", modules: "written" });
  });
});

describe("coverage", () => {
  const map = ok(doc(MAP));

  it("requires the siblings of each nested module path by default", () => {
    expect(sourcesOf(map)).toEqual({ include: ["src/*"], exclude: [] });
    const top = ok(
      doc(
        "system: {id: s, name: S, description: d}\nmodules:\n  - {id: a, path: lib, responsibility: r}",
      ),
    );
    expect(sourcesOf(top)).toEqual({ include: [], exclude: [] });
  });

  it("takes the map's sources, ! globs as exclusions", () => {
    const yaml = MAP.replace("modules:", "sources: ['src/*', '!src/shared', 'apps/*/']\nmodules:");
    expect(sourcesOf(ok(doc(yaml)))).toEqual({
      include: ["src/*", "apps/*"],
      exclude: ["src/shared"],
    });
    expect(isExcluded("src/shared", ["src/shared"])).toBe(true);
    expect(isExcluded("src/shared/x", ["src/shared"])).toBe(true);
    expect(isExcluded("src/sharedx", ["src/shared"])).toBe(false);
  });

  it("leaves out dot directories inside an excluded directory", () => {
    expect(isExcluded("apps/web/.storybook", ["apps/web"])).toBe(true);
    expect(isExcluded("apps/web/.storybook/x", ["apps/*"])).toBe(true);
    expect(isExcluded("apps/.cache", ["apps/*"])).toBe(true);
  });

  it("matches a dot directory only by a segment that starts with a dot", () => {
    expect(matchesSegment(".cache", "*")).toBe(false);
    expect(matchesSegment(".cache", ".*")).toBe(true);
    expect(matchesSegment(".cache", ".c*")).toBe(true);
    expect(matchesSegment("cache", "c*")).toBe(true);
  });

  it("counts a module path, a directory inside one and one holding one as belonging", () => {
    expect(belongs("src/cart", map)).toBe(true);
    expect(belongs("src/cart/x", map)).toBe(true);
    expect(belongs("src", map)).toBe(true);
    expect(belongs("src/carts", map)).toBe(false);
  });
});
