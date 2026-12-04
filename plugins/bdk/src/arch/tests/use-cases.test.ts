import { describe, expect, it } from "vitest";

import { run } from "../../shared/cli/index.ts";
import { archGroup } from "../index.ts";
import { checkResult } from "../schema/check.ts";
import { renderResult } from "../schema/render.ts";
import { checkArch } from "../use-cases/check.ts";
import type { ArchDeps } from "../use-cases/deps.ts";
import { moduleNames } from "../use-cases/modules.ts";
import { renderArch } from "../use-cases/render.ts";
import { doc, MAP, project, ROOT } from "./fixtures.ts";

// `bdk arch render` and `bdk arch check` over an in-memory project (ADR-0028).

const DOC = "docs/architecture.md";

/** The project of MAP: both module directories present. */
function shop(extra: Record<string, string> = {}) {
  return project({
    [DOC]: doc(MAP),
    "src/cart/index.ts": "",
    "src/checkout/index.ts": "",
    ...extra,
  });
}

async function bdk(deps: ArchDeps, argv: readonly string[]) {
  let stdout = "";
  let stderr = "";
  const code = await run({
    argv,
    version: "0.0.0",
    nodeVersion: "24.0.0",
    groups: [archGroup(deps)],
    stdout: (text) => (stdout += text),
    stderr: (text) => (stderr += text),
  });
  return { code, stdout, stderr };
}

describe("bdk arch render", () => {
  it("writes the three regions into the doc, then leaves it unchanged", () => {
    const deps = shop();
    const first = renderArch(deps);
    expect(renderResult.parse(first)).toEqual({
      ok: true,
      file: DOC,
      regions: [
        { name: "context", change: "added" },
        { name: "containers", change: "added" },
        { name: "modules", change: "added" },
      ],
      problems: [],
    });
    const text = deps.files.data.get(`${ROOT}/${DOC}`) ?? "";
    expect(text.startsWith(doc(MAP))).toBe(true);
    expect(text.match(/layout: elk/g)).toHaveLength(3);
    expect(renderArch(deps).regions.map((region) => region.change)).toEqual([
      "unchanged",
      "unchanged",
      "unchanged",
    ]);
  });

  it("writes nothing and exits 1 when the map is invalid", async () => {
    const deps = project({ [DOC]: doc("system: {id: s}\n") });
    const result = await bdk(deps, ["arch", "render", "--json"]);
    expect(result.code).toBe(1);
    const parsed = renderResult.parse(JSON.parse(result.stdout));
    expect(parsed.ok).toBe(false);
    expect(parsed.problems).toContain(
      "system.name: Invalid input: expected string, received undefined",
    );
    expect(deps.files.data.get(`${ROOT}/${DOC}`)).toBe(doc("system: {id: s}\n"));
  });

  it("fails with env errors without a doc or a map, at the configured path", async () => {
    const none = await bdk(project({}), ["arch", "render"]);
    expect(none.code).toBe(3);
    expect(none.stderr).toContain("the architecture doc docs/architecture.md does not exist");
    const deps = project({
      ".bdk/settings.yaml": "docs:\n  architecture: ARCHITECTURE.md\n",
      "ARCHITECTURE.md": "# Architecture\n",
    });
    const bare = await bdk(deps, ["arch", "render"]);
    expect(bare.code).toBe(3);
    expect(bare.stderr).toContain(
      "the architecture doc ARCHITECTURE.md holds no yaml bdk-architecture block",
    );
  });
});

describe("bdk arch check", () => {
  it("passes a rendered doc whose modules exist and cover the source directories", async () => {
    const deps = shop();
    renderArch(deps);
    const result = await bdk(deps, ["arch", "check", "--json"]);
    expect(result.code).toBe(0);
    expect(checkResult.parse(JSON.parse(result.stdout))).toEqual({
      ok: true,
      status: "checked",
      file: DOC,
      modules: 2,
      problems: [],
    });
  });

  it("fails a new source directory until the map has it", async () => {
    const deps = shop({ "src/search/index.ts": "" });
    renderArch(deps);
    const red = await bdk(deps, ["arch", "check"]);
    expect(red.code).toBe(1);
    expect(red.stdout).toBe(
      `arch: ${DOC}, 2 modules, 1 problem\n  unmapped: src/search belongs to no module; add it to the module map or leave it out with !src/search in sources\n`,
    );

    const mapped = MAP.replace(
      "modules:\n",
      "modules:\n  - id: search\n    path: src/search\n    responsibility: Finds things\n",
    );
    deps.files.data.set(`${ROOT}/${DOC}`, doc(mapped));
    expect(checkArch(deps).problems.map((problem) => problem.subject)).toEqual([
      "context",
      "containers",
      "modules",
    ]);
    renderArch(deps);
    expect(checkArch(deps)).toMatchObject({ ok: true, modules: 3 });
  });

  it("reports a missing module path, a stale diagram and honours sources with exclusions", () => {
    const yaml = MAP.replace("modules:", "sources: ['src/*', '!src/shared']\nmodules:");
    const deps = project({
      [DOC]: doc(yaml),
      "src/cart/index.ts": "",
      "src/shared/util.ts": "",
      "src/.cache/x": "",
    });
    renderArch(deps);
    const text = deps.files.data.get(`${ROOT}/${DOC}`) ?? "";
    deps.files.data.set(`${ROOT}/${DOC}`, text.replace("Buyer<br/>", "Shopper<br/>"));
    expect(checkArch(deps).problems).toEqual([
      {
        check: "path",
        subject: "checkout",
        message: "module checkout: src/checkout is no directory",
      },
      {
        check: "diagram",
        subject: "context",
        message: "the context diagram does not match the map; run bdk arch render",
      },
    ]);
  });

  it("reports a region whose markers are gone as missing", () => {
    const deps = shop();
    renderArch(deps);
    const text = deps.files.data.get(`${ROOT}/${DOC}`) ?? "";
    deps.files.data.set(`${ROOT}/${DOC}`, text.replace("<!-- /bdk-arch:modules -->", ""));
    expect(checkArch(deps).problems).toEqual([
      {
        check: "diagram",
        subject: "modules",
        message: "the modules diagram is missing; run bdk arch render",
      },
    ]);
  });

  it("passes with nothing to check without a doc or a map, and fails an invalid map", async () => {
    const none = await bdk(project({}), ["arch", "check"]);
    expect(none).toEqual({
      code: 0,
      stdout: `arch: ok, ${DOC} does not exist; nothing to check\n`,
      stderr: "",
    });
    expect(checkArch(project({ [DOC]: "# A\n" }))).toEqual({
      ok: true,
      status: "no-map",
      file: DOC,
      modules: 0,
      problems: [],
    });
    const invalid = checkArch(project({ [DOC]: doc("system: {id: s, name: S}\n") }));
    expect(invalid.ok).toBe(false);
    expect(invalid.problems).toEqual([
      {
        check: "map",
        subject: null,
        message: "system.description: Invalid input: expected string, received undefined",
      },
    ]);
  });
});

describe("moduleNames", () => {
  it("lists the module ids, null without a map, and throws on an invalid map", () => {
    expect(moduleNames(shop())).toEqual(["cart", "checkout"]);
    expect(moduleNames(project({}))).toBeNull();
    expect(() => moduleNames(project({ [DOC]: doc("system: 1\n") }))).toThrow(
      /module map in docs\/architecture.md is invalid/,
    );
  });
});
