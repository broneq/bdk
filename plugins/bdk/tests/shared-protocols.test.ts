import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

// The protocols every BDK agent follows live once, in reference skills preloaded into the
// agents (ADR-0030): `command-rules` into every agent, `check-protocol` into each agent that
// runs a skill which points to it. A skill that points to a protocol its agent does not
// preload runs without it.

const PLUGIN = join(import.meta.dirname, "..");
const AGENTS = join(PLUGIN, "agents");
const SKILLS = join(PLUGIN, "skills");

function preloads(agent: string): string[] {
  const text = readFileSync(join(AGENTS, `${agent}.md`), "utf8");
  const frontmatter = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? "";
  const data = parse(frontmatter) as { skills?: string[] };
  return data.skills ?? [];
}

const agents = readdirSync(AGENTS)
  .filter((file) => file.endsWith(".md"))
  .map((file) => file.slice(0, -".md".length));
const skills = readdirSync(SKILLS).map((skill) => ({
  skill,
  text: readFileSync(join(SKILLS, skill, "SKILL.md"), "utf8"),
}));

// "This block runs on the `bdk:implementer` agent", "This skill runs on the `bdk:lead` agent".
const RUNS_ON = /runs on the `bdk:([a-z0-9-]+)` agent/;

describe("shared protocols", () => {
  it("preloads command-rules into every agent", () => {
    expect(agents.filter((agent) => !preloads(agent).includes("command-rules"))).toEqual([]);
  });

  it("preloads check-protocol into the agent of every skill that points to it", () => {
    const pointing = skills.filter(
      ({ skill, text }) => skill !== "check-protocol" && text.includes("`check-protocol`"),
    );
    expect(pointing.map(({ skill }) => skill).sort()).toEqual([
      "conform-part",
      "execute-waves",
      "implement-part",
      "repair-wave",
      "review-round",
    ]);
    const missing = pointing.flatMap(({ skill, text }) => {
      const agent = RUNS_ON.exec(text)?.[1];
      if (agent === undefined) return [`${skill}: names no agent it runs on`];
      return preloads(agent).includes("check-protocol") ? [] : [`${skill}: bdk:${agent}`];
    });
    expect(missing).toEqual([]);
  });

  it("writes the check protocol only in check-protocol", () => {
    const copies = skills
      .filter(
        ({ skill, text }) => skill !== "check-protocol" && text.includes("character for character"),
      )
      .map(({ skill }) => skill);
    expect(copies).toEqual([]);
  });
});
