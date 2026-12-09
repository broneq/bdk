import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { parse } from "yaml";

// Claude Code lists every skill the model may invoke as `- <plugin>:<name>: <description>` in
// one listing, whose budget is 1% of the context window in characters: 30000 on Sonnet with
// 1M tokens (Claude Code 2.1.292). Over it, skills lose their description in listing order, and
// a skill listed by name only is routed by its name alone (#529: bdk:verify-design lost its
// description and a prompt asking to check a design started it in 1 run of 3). The plugins of
// this marketplace together keep to LISTING_BUDGET, leaving the rest for Claude Code's own
// skills and other plugins (CONTRIBUTING.md, "Adding a skill").

const root = join(import.meta.dirname, "..");
const LISTING_BUDGET = 21000;

interface Frontmatter {
  name: string;
  description: string;
  when_to_use?: string;
  "disable-model-invocation"?: boolean;
}

function listingLines(): string[] {
  return readdirSync(join(root, "plugins")).flatMap((plugin) => {
    const skills = join(root, "plugins", plugin, "skills");
    if (!existsSync(skills)) return [];
    return readdirSync(skills)
      .map((skill) => join(skills, skill, "SKILL.md"))
      .filter((file) => existsSync(file))
      .map((file) => parse(readFileSync(file, "utf8").split(/^---$/m)[1] ?? "") as Frontmatter)
      .filter((skill) => skill["disable-model-invocation"] !== true)
      .map((skill) => {
        const text = skill.when_to_use
          ? `${skill.description} - ${skill.when_to_use}`
          : skill.description;
        return `- ${plugin}:${skill.name}: ${text}`;
      });
  });
}

it(`keeps the skill listing of all plugins within ${LISTING_BUDGET} characters`, () => {
  const lines = listingLines();
  expect(lines.length).toBeGreaterThan(40);
  expect(lines.join("\n").length).toBeLessThanOrEqual(LISTING_BUDGET);
});
