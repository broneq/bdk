import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

import { RULE_KINDS, RULE_STAGES } from "../src/config/index.ts";
import { isRuleFile, KINDS, parseRule, STAGES } from "../src/rules/domain/rule.ts";
import type { Rule } from "../src/rules/domain/rule.ts";

// The BDK rule pack as shipped (ADR-0037): every file valid, the stages its review set, and
// every measurement a rule names on record.

const PACK = join(import.meta.dirname, "..", "rules");
const REPO = join(import.meta.dirname, "..", "..", "..");
const ADMITTED = ["effective", "corrects the model"];

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
  );
}

const files = walk(PACK)
  .map((path) => relative(PACK, path).split(sep).join("/"))
  .filter(isRuleFile)
  .sort();

const parsed = files.map((relPath) => ({
  relPath,
  rule: parseRule({
    relPath,
    file: `rules/${relPath}`,
    content: readFileSync(join(PACK, relPath), "utf8"),
  }),
}));

const rules = parsed.flatMap(({ rule }) => (typeof rule === "string" ? [] : [rule]));

/** The class cell of the bullet's row in a report's per-bullet table, if the row exists. */
function classOf(report: string, bullet: string): string | undefined {
  for (const line of report.split("\n")) {
    const cells = line.split("|").map((cell) => cell.trim());
    // | id | haiku | sonnet | with | without | class | correction |
    if (cells[1] === bullet && cells.length >= 8) return cells[6];
  }
  return undefined;
}

describe("BDK rule pack", () => {
  it("holds rules", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(parsed.map(({ relPath, rule }) => [relPath, rule]))("%s is valid", (_, rule) => {
    expect(typeof rule === "string" ? rule : "valid").toBe("valid");
  });

  it("uses unique ids with the BDK- prefix", () => {
    const ids = rules.map((rule) => rule.id);
    expect(ids.filter((id) => !id.startsWith("BDK-"))).toEqual([]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("uses the stages and kinds the configuration accepts for a project rule", () => {
    expect(RULE_STAGES).toEqual(STAGES);
    expect(RULE_KINDS).toEqual(KINDS);
  });

  it("keeps the plan stage only in the rules a plan decides", () => {
    const plan = rules.filter((rule) => rule.stages.includes("plan")).map((rule) => rule.id);
    expect(plan.sort()).toEqual([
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

  it("keeps the design stage only in the rules a design decides", () => {
    const design = rules.filter((rule) => rule.stages.includes("design")).map((rule) => rule.id);
    expect(design.sort()).toEqual([
      "BDK-ARCH-2",
      "BDK-ARCH-3",
      "BDK-ARCH-4",
      "BDK-ARCH-8",
      "BDK-DP-8",
      "BDK-EJ-1",
      "BDK-EJ-2",
      ...Array.from({ length: 9 }, (_, i) => `BDK-SEC-${i + 1}`),
    ]);
  });

  it("keeps BDK-PL-4 out: v3 runs parts in one checkout (ADR-0043)", () => {
    expect(rules.map((rule) => rule.id)).not.toContain("BDK-PL-4");
  });

  it("ships the javascript, typescript and react language packs, each for its own files", () => {
    const globs = (language: string): string[] => [
      ...new Set(rules.filter((rule) => rule.language === language).flatMap((rule) => rule.paths)),
    ];
    expect(globs("javascript").sort()).toEqual(["**/*.cjs", "**/*.js", "**/*.jsx", "**/*.mjs"]);
    expect(globs("typescript").sort()).toEqual(["**/*.cts", "**/*.mts", "**/*.ts", "**/*.tsx"]);
    expect(globs("react").sort()).toEqual(["**/*.jsx", "**/*.tsx"]);
  });

  it.each(rules.flatMap((rule): [string, Rule][] => (rule.measured ? [[rule.id, rule]] : [])))(
    "%s names a measurement on record that shows its effect",
    (_, rule) => {
      const { report, bullet, class: cls } = rule.measured ?? { report: "", bullet: "", class: "" };
      expect(ADMITTED).toContain(cls);
      const text = readFileSync(join(REPO, report), "utf8");
      expect(classOf(text, bullet), `${report} has no row ${bullet} of class ${cls}`).toBe(cls);
    },
  );
});
