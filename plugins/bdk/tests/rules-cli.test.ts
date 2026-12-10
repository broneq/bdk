import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { build } from "../build.ts";
import { forSchema } from "../src/rules/schema/for.ts";

// `bdk rules for` end to end (`docs/bdk/concepts/rules.md`): a copy of the plugin with its rule pack,
// built by `build.ts`, run through `bin/bdk` from a temporary project.

const PLUGIN = join(import.meta.dirname, "..");

let root: string;
let plugin: string;
let project: string;

function write(path: string, text: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
}

beforeAll(async () => {
  root = mkdtempSync(join(tmpdir(), "bdk-rules-"));
  plugin = join(root, "plugin");
  project = join(root, "project");
  for (const dir of [".claude-plugin", "bin", "rules"]) {
    cpSync(join(PLUGIN, dir), join(plugin, dir), { recursive: true });
  }
  await build({ outfile: join(plugin, "dist", "bdk.mjs") });
  write(
    join(project, ".bdk", "settings.yaml"),
    [
      "languages: [typescript, react]",
      "rules:",
      "  UI-1:",
      "    paths: [src/**/*.tsx]",
      "    stages: [review]",
      "    file: docs/ui-1.md",
      "  API-1:",
      "    text: Parse the body with the schema.",
      "",
    ].join("\n"),
  );
  write(join(project, ".bdk", "settings.local.yaml"), "rules:\n  BDK-CQ-4: {enabled: false}\n");
  write(join(project, "docs", "ui-1.md"), "---\ntitle: UI\n---\n\nUse the design tokens.\n");
});

afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

function bdk(args: readonly string[]): { status: number | null; stdout: string; stderr: string } {
  const { status, stdout, stderr } = spawnSync(join(plugin, "bin", "bdk"), args, {
    cwd: project,
    encoding: "utf8",
  });
  return { status, stdout, stderr };
}

describe("bdk rules for, built", () => {
  it("selects the general, TypeScript, React and project rules of a review of a .tsx file, less the disabled", () => {
    const { status, stdout, stderr } = bdk([
      "rules",
      "for",
      "--stage",
      "review",
      "--files",
      "src/App.tsx",
      "--json",
    ]);
    expect([status, stderr]).toEqual([0, ""]);
    const result = forSchema.parse(JSON.parse(stdout));
    const ids = result.rules.map((rule) => rule.id);
    expect(ids).toEqual(
      expect.arrayContaining(["BDK-ARCH-1", "BDK-TQ-1", "BDK-REACT-1", "BDK-TS-1"]),
    );
    expect(ids.filter((id) => id === "BDK-CQ-4" || /^BDK-(JS|PL)-/.test(id))).toEqual([]);
    expect(ids.slice(-2)).toEqual(["API-1", "UI-1"]);
    expect(result.rules.find((rule) => rule.id === "UI-1")).toMatchObject({
      origin: "project",
      file: "docs/ui-1.md",
      text: "Use the design tokens.",
    });
    expect(result.warnings).toEqual([]);
  });

  it("leaves the React rules out for a .ts file and the language packs out of a design", () => {
    const review = bdk(["rules", "for", "--stage", "review", "--files", "src/util.ts", "--json"]);
    const ids = forSchema.parse(JSON.parse(review.stdout)).rules.map((rule) => rule.id);
    expect(ids.filter((id) => id.startsWith("BDK-REACT") || id === "UI-1")).toEqual([]);
    expect(ids).toContain("API-1");
    expect(ids).toContain("BDK-TS-7");
    const design = bdk(["rules", "for", "--stage", "design", "--json"]);
    expect(forSchema.parse(JSON.parse(design.stdout)).rules.map((rule) => rule.id)).toEqual([
      "BDK-ARCH-2",
      "BDK-ARCH-3",
      "BDK-ARCH-4",
      "BDK-ARCH-8",
      "BDK-DP-8",
      "BDK-EJ-1",
      "BDK-EJ-2",
      "BDK-SEC-1",
      "BDK-SEC-2",
      "BDK-SEC-3",
      "BDK-SEC-4",
      "BDK-SEC-5",
      "BDK-SEC-6",
      "BDK-SEC-7",
      "BDK-SEC-8",
      "BDK-SEC-9",
    ]);
  });

  it("selects the plan rules of the pack: the ones a plan decides", () => {
    const plan = bdk(["rules", "for", "--stage", "plan", "--json"]);
    expect(forSchema.parse(JSON.parse(plan.stdout)).rules.map((rule) => rule.id)).toEqual([
      "BDK-ARCH-1",
      "BDK-ARCH-2",
      "BDK-ARCH-3",
      "BDK-ARCH-4",
      "BDK-ARCH-5",
      "BDK-ARCH-8",
      "BDK-CQ-1",
      "BDK-CQ-3",
      "BDK-CQ-7",
      "BDK-CQ-8",
      "BDK-EJ-1",
      "BDK-EJ-2",
      "BDK-PL-1",
      "BDK-PL-2",
      "BDK-PL-3",
      "BDK-TQ-1",
      "BDK-TQ-11",
    ]);
  });
});
