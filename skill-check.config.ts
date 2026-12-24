// Every plugin's skills and agents, checked in strict mode by tests/skill-check.test.ts
// (CONTRIBUTING.md, "Checks"). Plugins are found by listing plugins/, so a new
// one is checked without an edit here. The kit's own skill also keeps its stricter
// self-check, plugins/bdk-skill-kit/skill-check.config.ts.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "./plugins/bdk-skill-kit/src/index.ts";
import type { Config } from "./plugins/bdk-skill-kit/src/index.ts";

// Plugins whose descriptions were admitted by with/without evals (evals/RESULTS.md) trigger
// with "Load it when|before ...", and this repository holds them to `description-shape`
// (CONTRIBUTING.md, "Adding a skill"); rewording the trigger itself would void that
// measurement (ADR-0025), so only the clause before it was shortened.
const LOAD_IT_TRIGGER = ["bdk-craft", "bdk-explain"];

// `bdk` is out of `description-shape` for now: its 55 over-long descriptions carry the
// routing of the workflow, measured block by block, and 1 of them has a trigger clause
// longer than the whole limit. Rewording them is work of its own, with its own evals.
const DESCRIPTION_SHAPE_EXEMPT = ["bdk"];

// `explain` needs the room: its trigger clause alone is 226 characters, and it is the
// clause the eval measured. Lower it when the skill's trigger gets shorter.
const DESCRIPTION_SHAPE_OVERRIDES = { explain: 340 };

const plugins = readdirSync(join(import.meta.dirname, "plugins"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

const targets: Config["targets"] = plugins.flatMap((plugin) =>
  (["skills", "agents"] as const)
    .filter((kind) => existsSync(join(import.meta.dirname, "plugins", plugin, kind)))
    .map((kind) => {
      const rules: NonNullable<Config["targets"][number]["rules"]> = {};
      if (kind === "skills" && LOAD_IT_TRIGGER.includes(plugin)) {
        rules["description-front-loaded"] = [
          "warning",
          { trigger: "\\b(Use (when|for|on|if|whenever)|Load it (when|before|whenever))\\b" },
        ];
      }
      if (DESCRIPTION_SHAPE_EXEMPT.includes(plugin)) rules["description-shape"] = "off";
      return {
        kind,
        name: `${plugin}/${kind}`,
        dirs: [`plugins/${plugin}/${kind}`],
        ...(Object.keys(rules).length > 0 ? { rules } : {}),
      };
    }),
);

// Skills of `bdk` whose SKILL.md was above the default `word-limit` of 3000 words when the
// rule arrived (#573). Each keeps a limit just above its size then, so it cannot grow;
// lower or drop an entry when the skill shrinks.
const WORD_LIMIT_OVERRIDES = {
  "design-architecture": 4700,
  design: 4600,
  "plan-draft": 3900,
  "spec-conformance": 3400,
};

export default defineConfig({
  targets,
  rules: {
    "word-limit": ["error", { overrides: WORD_LIMIT_OVERRIDES }],
    "description-shape": ["error", { overrides: DESCRIPTION_SHAPE_OVERRIDES }],
  },
});
