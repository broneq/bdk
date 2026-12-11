// The settings schema (ADR-0008). One strict zod
// schema of the resolved configuration: a default on every leaf, `prefault({})` on every nested
// object so its inner defaults apply (zod 4's `default({})` would skip them).

import { z } from "zod";

/** A key segment, a role, an orchestrator or an item id. */
export const KEBAB = /^[a-z0-9][a-z0-9-]*$/;

const kebab = z.string().regex(KEBAB, "must be kebab-case (a-z, 0-9, -)");
const text = z.string().min(1, "must not be empty");
const count = (fallback: number, description: string) =>
  z.int().min(1).default(fallback).meta({ description });
/** The user-facing text of a key; the settings Reference is generated from it. */
const about = (description: string) => ({ description });

/** Who runs the lines of a check point (ADR-0045): the agent, or `bdk check run`. */
export const CHECK_RUNNERS = ["agent", "cli"] as const;

/** Keys only the user's own layers (global, local) may set (ADR-0045). */
export const PERSONAL_KEYS = ["execution.checks"] as const;

/** The check points of `bdk check prepare --at` (ADR-0011). */
export const CHECK_POINTS = ["part", "wave", "review"] as const;

const Check = z.strictObject({
  id: kebab.meta(
    about("Names the command; other layers and `bdk config set` address it by this id."),
  ),
  command: text.meta(
    about(
      "Shell command run from the project root. A `{files}` in it is replaced by the changed files, and the command is skipped when there are none.",
    ),
  ),
  when: z
    .array(
      z.enum(CHECK_POINTS, {
        error: () => `must be one of ${CHECK_POINTS.join(", ")}`,
      }),
    )
    .min(1, "must hold at least one point")
    .refine((points) => new Set(points).size === points.length, "must not repeat a point")
    .optional()
    .meta(
      about(
        "Check points the command runs at: `part` after each plan part, `wave` after each wave of execute, `review` in each review round; every point when absent.",
      ),
    ),
  /** Seconds, at most a day (a longer timer overflows); `bdk check prepare` defaults it. */
  timeout: z
    .int()
    .min(1)
    .max(86_400)
    .optional()
    .meta(
      about(
        "Seconds the agent's Bash call of the command may run, capped by `env.BASH_MAX_TIMEOUT_MS` of `.claude/settings.json` (600 s by default); 600 when absent.",
      ),
    ),
  paths: z
    .array(text)
    .min(1, "must hold at least one glob")
    .optional()
    .meta(
      about(
        "Globs of the files the command checks, matched like rule paths. The command gets only the files they match (the picked tests of a test item at `part`, the changed files otherwise), and is skipped when it gets files and none matches; every file when absent.",
      ),
    ),
});

const E2e = z.strictObject({
  id: kebab.meta(
    about("Names the entry; other layers and `bdk config set` address it by this id."),
  ),
  start: text.meta(about("Command that starts the product for the E2E tester.")),
  ready: text.meta(
    about("URL that answers, or command that exits 0, once the started product is ready."),
  ),
  driver: z
    .enum(["cli", "http", "browser"])
    .meta(
      about("How the E2E tester uses the product: as a command line, over HTTP, or in a browser."),
    ),
  env: z
    .record(
      z.string().regex(/^[A-Za-z_][A-Za-z0-9_]*$/),
      z.string().meta(about("Value of the environment variable.")),
    )
    .optional()
    .meta({ ...about("Environment variables set for `start`."), entry: "name" }),
  /** Read only for `driver: browser`; the e2e tester takes an absent field as `playwright`. */
  browser: z
    .enum(["playwright", "chrome-devtools-mcp"])
    .optional()
    .meta(
      about(
        "Browser tool the E2E tester drives; read only for `driver: browser`, where an absent value means `playwright`.",
      ),
    ),
});

/** The agent roles `models` configures; each is the `name` of an agent of the plugin. */
export const MODEL_ROLES = [
  "lead",
  "intake",
  "explorer",
  "verifier",
  "implementer",
  "conformer",
  "reviewer",
  "integration-reviewer",
  "comment-auditor",
  "e2e-tester",
  "judge",
  "designer",
  "ui-designer",
  "planner",
  "analyst",
] as const;

/** Claude Code's reasoning effort levels, which the `Agent` tool and agent frontmatter take. */
export const EFFORTS = ["low", "medium", "high", "xhigh", "max"] as const;

const effort = (description: string) => z.enum(EFFORTS).optional().meta(about(description));

const RoleModel = z
  .strictObject(
    {
      model: text
        .optional()
        .meta(
          about("Model name or alias the agent of this role runs on; its default when absent."),
        ),
      effort: effort("Reasoning effort of the agent of this role; the session's when absent."),
    },
    {
      error: (issue) =>
        issue.code === "invalid_type" && typeof issue.input === "string"
          ? `must be a mapping with model and effort (${[...(issue.path ?? []), "model"].join(".")}: ${issue.input})`
          : undefined,
    },
  )
  .meta(about("Model and effort the agent of this role runs with."));

const Step = z.strictObject({
  id: kebab.meta(about("The step of the orchestrator this entry changes.")),
  enabled: z.boolean().optional().meta(about("`false` skips the step.")),
  use: text.optional().meta(about("Project skill or agent that runs instead of the step's block.")),
});

/** The stages and kinds of a rule (ADR-0037); `rules/domain/rule.ts` holds the same. */
export const RULE_STAGES = ["design", "plan", "execute", "review"] as const;
export const RULE_KINDS = ["house", "knowledge"] as const;
/** The prefix of the BDK pack's rule ids. */
export const PACK_PREFIX = "BDK-";
/** A rule id (ADR-0008): the one key that keeps its case. */
export const RULE_ID = /^[A-Za-z0-9][A-Za-z0-9-]*$/;

const ruleId = z.string().regex(RULE_ID, "must be a rule id (letters, digits and -)");

const RuleEntry = z
  .strictObject({
    text: text
      .optional()
      .meta(
        about("The rule text, Markdown; a project rule holds exactly one of `text` and `file`."),
      ),
    file: text
      .optional()
      .meta(
        about(
          "Markdown file holding the rule text, relative to the project root (to the directory of the global settings file in the global layer); a leading `---` frontmatter block is skipped.",
        ),
      ),
    kind: z
      .enum(RULE_KINDS)
      .optional()
      .meta(
        about(
          "`house` (a choice among valid alternatives, the default) or `knowledge` (a fact about a library, language or tool).",
        ),
      ),
    paths: z
      .array(text)
      .min(1, "must name at least one glob")
      .optional()
      .meta(
        about(
          'Globs, relative to the project root, of the files the rule governs; `["**"]` when absent.',
        ),
      ),
    stages: z
      .array(z.enum(RULE_STAGES))
      .min(1, "must name at least one stage")
      .refine((stages) => new Set(stages).size === stages.length, "must not repeat a stage")
      .optional()
      .meta(
        about(
          "Stages whose roles read the rule, among `design`, `plan`, `execute` and `review`; `[execute, review]` when absent.",
        ),
      ),
    source: text.optional().meta(about("Where the fact of a `knowledge` rule is documented.")),
    verified: z.iso
      .date("must be a date YYYY-MM-DD")
      .optional()
      .meta(about("The date (`YYYY-MM-DD`) the fact of a `knowledge` rule was last checked.")),
    enabled: z
      .boolean()
      .optional()
      .meta(about("`false` switches the rule off, so no role reads it; `true` when absent.")),
  })
  .meta(
    about(
      "A rule: a project rule holds `text` or `file`; an entry whose id starts with `BDK-` sets only `enabled`, `paths` or `stages` of that pack rule.",
    ),
  );

/** Fields an entry for a pack rule may set: the pack's text and kind stay the pack's. */
const PACK_FIELDS: ReadonlySet<string> = new Set(["enabled", "paths", "stages"]);

/**
 * A rule entry's checks across its fields (ADR-0008). Checks that a
 * higher layer can still satisfy carry `resolved: true`, so `validate` reports them only on the
 * full merge, like a missing required field.
 */
function checkRules(rules: Record<string, z.infer<typeof RuleEntry>>, ctx: z.RefinementCtx): void {
  for (const [id, entry] of Object.entries(rules)) {
    if (id.startsWith(PACK_PREFIX)) {
      for (const field of Object.keys(entry).filter((name) => !PACK_FIELDS.has(name))) {
        ctx.addIssue({
          code: "custom",
          path: [id, field],
          message: "a BDK- entry takes only enabled, paths and stages",
        });
      }
      continue;
    }
    if (entry.text !== undefined && entry.file !== undefined) {
      ctx.addIssue({
        code: "custom",
        path: [id],
        message: "a project rule holds exactly one of text and file",
      });
    } else if (entry.text === undefined && entry.file === undefined) {
      ctx.addIssue({
        code: "custom",
        path: [id],
        message: "a project rule holds exactly one of text and file",
        params: { resolved: true },
      });
    }
    for (const field of ["source", "verified"] as const) {
      if (entry.kind === "knowledge" && entry[field] === undefined) {
        ctx.addIssue({
          code: "custom",
          path: [id, field],
          message: "required, missing",
          params: { resolved: true },
        });
      }
      if (entry.kind !== "knowledge" && entry[field] !== undefined) {
        ctx.addIssue({
          code: "custom",
          path: [id, field],
          message: "belongs to knowledge rules only",
          params: { resolved: true },
        });
      }
    }
  }
}

/** A path inside the project: relative to its root, without a `..` segment. */
const projectPath = text.refine(
  (path) =>
    !path.startsWith("/") && !/^[A-Za-z]:/.test(path) && !path.split(/[\\/]/).includes(".."),
  "must be a path relative to the project root, without ..",
);

/** The trackers `tracker.kind` names (ADR-0028); BDK knows how to use `github` itself. */
export const TRACKER_KINDS = ["github", "jira", "other"] as const;

const Tracker = z.strictObject({
  kind: z
    .enum(TRACKER_KINDS)
    .default("github")
    .meta(
      about(
        "The issue tracker that holds the spec of each change: `github`, which BDK uses through `gh`, or `jira` or `other`, which it uses as `tracker.instructions` say.",
      ),
    ),
  address: text
    .optional()
    .meta(
      about(
        "Where the issues live: `owner/repo` for `github`, the project's URL for `jira` or `other` (for Jira the URL of the project's board or issue list, which names the project key). For `github` an absent value means the repository of the `origin` remote; required for the other kinds.",
      ),
    ),
  instructions: text
    .optional()
    .meta(
      about(
        "How an agent reads, creates and edits an issue, adds a comment, sets the status and creates sub-issues with their blocked-by relations, with the tools this project has (a CLI or a tracker MCP server); required for `jira` and `other`, extra notes for `github`.",
      ),
    ),
  publish: z
    .enum(["comments", "artifacts"])
    .default("comments")
    .meta(
      about(
        "Where `bdk tracker` publishes the BDK design, plan and review on a GitHub issue: `comments`, or `artifacts`, the versioned documents GitHub attaches to an issue (a preview; the repository must have them, or the first publication fails). Only for `github`.",
      ),
    ),
});

/**
 * The tracker's checks across its fields (ADR-0028). Each carries `resolved: true`: a higher
 * layer may still set `kind`, `address` or `instructions`, so only the full merge decides. The
 * address is free text for every kind, so `bdk config set` can switch a project from `github`
 * to another kind key by key (instructions, address, then kind).
 */
function checkTracker(tracker: z.infer<typeof Tracker>, ctx: z.RefinementCtx): void {
  const fail = (path: string, message: string): void => {
    ctx.addIssue({ code: "custom", path: [path], message, params: { resolved: true } });
  };
  if (tracker.kind === "github") return;
  if (tracker.address === undefined) fail("address", `required when kind is ${tracker.kind}`);
  if (tracker.instructions === undefined) {
    fail("instructions", `required when kind is ${tracker.kind}`);
  }
}

const gate = (description: string) =>
  z.enum(["manual", "auto"]).default("manual").meta(about(description));

const checks = (what: string) =>
  z
    .array(Check)
    .default([])
    .meta(
      about(
        `Commands that ${what}; \`bdk check prepare\` prints each as a line the agent runs, named by its \`id\`.`,
      ),
    );

export const SettingsSchema = z
  .strictObject({
    tools: z
      .strictObject({
        test: checks("run the project's tests"),
        lint: checks("lint the project"),
        build: checks("build the project"),
        e2e: z
          .array(E2e)
          .default([])
          .meta(about("How to start the product so the E2E tester can use it as a user would.")),
      })
      .prefault({})
      .meta({
        ...about("The project's commands, which `/bdk:setup` detects."),
        examples: [
          {
            test: [
              { id: "vitest", command: "pnpm test", when: ["wave", "review"] },
              {
                id: "vitest-related",
                command: "pnpm vitest related --run {files}",
                when: ["part"],
                paths: ["src/**/*.ts"],
              },
            ],
            lint: [
              { id: "eslint", command: "pnpm lint", when: ["review"] },
              {
                id: "eslint-changed",
                command: "pnpm eslint {files}",
                when: ["part"],
                paths: ["**/*.ts"],
              },
            ],
            build: [{ id: "vite", command: "pnpm build" }],
            e2e: [
              { id: "web", start: "pnpm dev", ready: "http://localhost:5173", driver: "browser" },
            ],
          },
        ],
      }),
    languages: z
      .array(kebab)
      .default([])
      .meta({
        ...about(
          "Languages of the project; `bdk rules for` picks the rule pack's language rules by them.",
        ),
        examples: [["typescript", "react"]],
      }),
    rules: z
      .record(ruleId, RuleEntry)
      .superRefine(checkRules)
      .default({})
      .meta({
        ...about(
          "The project's own rules and changes to the rules of the BDK rule pack, each by its rule id; an id starting with `BDK-` changes the pack rule of that id.",
        ),
        entry: "id",
        examples: [
          {
            "API-1": {
              paths: ["src/api/**"],
              text: "Every handler under `src/api/` parses its request body with the schema in `src/api/schemas/`.",
            },
            "GATEWAY-1": {
              stages: ["design", "plan", "review"],
              file: "docs/conventions/gateway.md",
            },
            "BDK-DP-2": { enabled: false },
          },
        ],
      }),
    models: z
      .partialRecord(z.enum(MODEL_ROLES), RoleModel)
      .default({})
      .meta({
        ...about(
          "Model and effort per agent role, each role named after its agent: `lead`, `intake`, `explorer`, `verifier`, `implementer`, `conformer`, `reviewer`, `integration-reviewer`, `comment-auditor`, `e2e-tester`, `judge`, `designer`, `ui-designer`, `planner` or `analyst`; a field not set leaves the agent on its default model and the session's effort.",
        ),
        entry: "role",
        examples: [
          {
            implementer: { model: "opus", effort: "high" },
            reviewer: { model: "sonnet" },
            planner: { effort: "xhigh" },
          },
        ],
      }),
    policy: z
      .strictObject({
        gates: z
          .strictObject({
            review: gate(
              "`manual`: you decide fix, accept or defer for each finding of a review round; `auto`: triage decides by each finding's level.",
            ),
          })
          .prefault({})
          .meta(about("Where a stage stops for your decision.")),
        design: z
          .strictObject({
            ux: z
              .enum(["auto", "on", "off"])
              .default("auto")
              .meta(
                about(
                  "Whether `/bdk:design` designs the user experience of a Change (the UI explorer and the `design-ui` block) before its architecture: `auto` when the Change touches a UI surface, `on` for every Change, `off` never.",
                ),
              ),
          })
          .prefault({})
          .meta(about("What the design stage covers besides the architecture.")),
        questions: z
          .enum(["decide-and-record", "stop"])
          .default("stop")
          .meta(
            about(
              "What a skill does with an open question: `stop` asks you; `decide-and-record` takes the recommended answer and records it.",
            ),
          ),
        budgets: z
          .strictObject({
            "part-attempts": count(
              3,
              "Most implementer runs one plan part gets in one `/bdk:execute` run before it counts as blocked.",
            ),
            "review-rounds": count(3, "Most review rounds one `/bdk:auto-review` run takes."),
            verifier: count(3, "Most verifier passes one design or plan orchestrator run spends."),
          })
          .prefault({})
          .meta(about("Limits on retries, so a run ends.")),
        escalation: z
          .strictObject({
            model: text
              .default("opus")
              .meta(
                about(
                  "Model the last implementer run of a plan part runs on, within its `policy.budgets.part-attempts`.",
                ),
              ),
            effort: effort(
              "Effort of the last implementer run of a plan part; when absent that run takes `models.implementer.effort`.",
            ),
          })
          .prefault({})
          .meta(about("What a run does before it gives up on a part.")),
      })
      .prefault({})
      .meta({
        ...about(
          "How autonomous a run is: gates, design coverage, questions, budgets and escalation.",
        ),
        examples: [
          {
            gates: { review: "auto" },
            questions: "decide-and-record",
            budgets: { "part-attempts": 4, "review-rounds": 2 },
          },
        ],
      }),
    plan: z
      .strictObject({
        part: z
          .strictObject({
            "max-tasks": count(
              5,
              "Most tasks in one plan part; `bdk plan check` reports a larger part.",
            ),
            "max-files": count(
              10,
              "Most files one plan part may touch; `bdk plan check` reports a larger part.",
            ),
            "max-bytes": count(
              8192,
              "Most bytes of one plan part file; `bdk plan check` reports a larger part.",
            ),
          })
          .prefault({})
          .meta(about("Size limits of one plan part, so one agent can finish it.")),
        verify: z
          .strictObject({
            "max-context-tokens": count(
              120000,
              "Most tokens one plan verifier reads of its parts and the project files they list, estimated at 4 bytes a token, the issue included; `bdk plan check` cuts the parts into verify groups by it, and `/bdk:plan` starts one verifier per group.",
            ),
          })
          .prefault({})
          .meta(about("How `/bdk:plan` shares the verification of a plan among verifiers.")),
      })
      .prefault({})
      .meta({
        ...about("Rules for the plans `/bdk:plan` writes."),
        examples: [{ part: { "max-tasks": 4, "max-files": 8 } }],
      }),
    steps: z
      .record(
        kebab,
        z
          .array(Step)
          .meta(about("Changes to the steps of this orchestrator, each by the step's `id`.")),
      )
      .default({})
      .meta({
        ...about(
          "Not read by any orchestrator yet: per-orchestrator step changes the configuration accepts.",
        ),
        entry: "orchestrator",
        examples: [{ "auto-review": [{ id: "e2e", enabled: false }] }],
      }),
    execution: z
      .strictObject({
        lead: z
          .enum(["background", "foreground"])
          .default("background")
          .meta(
            about(
              "Whether the lead agent of `/bdk:execute`, `/bdk:auto-review` and `/bdk:pr-review` runs in the background or in your session.",
            ),
          ),
        /** Agents a lead starts at once; 10 from the concurrency probe of #200. */
        "max-parallel": count(
          10,
          "Most agents a lead starts at once: the reviewers of a review round, the pull requests `/bdk:pr-review` reviews together, the parts of a wave the execute lead builds together.",
        ),
        checks: z
          .enum(CHECK_RUNNERS)
          .default("agent")
          .meta(
            about(
              "Who runs the project's checks at a check point: `agent`, each command as its own Bash call of the agent, so your permission rules and hooks see it; `cli`, `bdk check run` runs them all in one call, faster but outside your per-command permission rules. Set `cli` only in your own layer (`.bdk/settings.local.yaml` or the global file), never in the committed `.bdk/settings.yaml`.",
            ),
          ),
        parallel: z
          .boolean()
          .default(true)
          .meta(
            about(
              "Whether the execute lead builds the parts of a wave at the same time in your checkout; `false` builds them one at a time, for a project whose tests share state such as a database, a port or a fixed output file.",
            ),
          ),
      })
      .prefault({})
      .meta({
        ...about("How the lead agents run."),
        examples: [{ lead: "foreground", "max-parallel": 4, parallel: false, checks: "agent" }],
      }),
    docs: z
      .strictObject({
        adr: z
          .strictObject({
            dir: projectPath
              .default("docs/adr")
              .meta(
                about(
                  "Directory of the project's ADRs, relative to the project root; with `layout: modules` the system-wide ones are in its `global/`.",
                ),
              ),
            index: projectPath
              .optional()
              .meta(
                about(
                  "The ADR index `bdk adr index` generates, relative to the project root; `<docs.adr.dir>/README.md` when absent.",
                ),
              ),
            layout: z
              .enum(["modules", "flat"])
              .default("modules")
              .meta(
                about(
                  "`modules`: system-wide ADRs in `<dir>/global/`, the ADRs of one module in `<dir>/<module>/`, the module named in the module map; `flat`: every ADR in `<dir>`.",
                ),
              ),
          })
          .prefault({})
          .meta(about("Where the project keeps its architecture decision records.")),
        architecture: projectPath
          .default("docs/architecture.md")
          .meta(
            about("The C4 architecture doc with the module map, relative to the project root."),
          ),
        glossary: projectPath
          .default("GLOSSARY.md")
          .meta(
            about(
              "The domain glossary, relative to the project root: a `GLOSSARY.md` for one context, or the `GLOSSARY-MAP.md` that lists the glossary of each context.",
            ),
          ),
      })
      .prefault({})
      .meta({
        ...about(
          "Where the living documentation lives: ADRs, the architecture doc and the glossary. Skills and the CLI take these paths from here only; `/bdk:setup` writes the locations a project already uses.",
        ),
        examples: [
          {
            adr: { dir: "doc/decisions", layout: "flat" },
            architecture: "ARCHITECTURE.md",
            glossary: "docs/glossary.md",
          },
        ],
      }),
    tracker: Tracker.superRefine(checkTracker)
      .prefault({})
      .meta({
        ...about(
          "The issue tracker that holds the spec of each change; `/bdk:setup` detects it from the repository.",
        ),
        examples: [
          { kind: "github", address: "acme/ledger" },
          {
            kind: "jira",
            address: "https://acme.atlassian.net/jira/software/projects/LEDG/boards/1",
            instructions:
              "Use the Atlassian MCP server: getJiraIssue to read, editJiraIssue to edit the description, addCommentToJiraIssue for a comment, transitionJiraIssue for the status, createJiraIssue with parent for a sub-issue and createIssueLink of type Blocks for blocked-by.",
          },
        ],
      }),
    hooks: z
      .strictObject({
        "subagent-git": z
          .boolean()
          .default(false)
          .meta(
            about(
              "`true` makes the `PreToolUse` guard deny git commands that change history in every subagent except the lead.",
            ),
          ),
      })
      .prefault({})
      .meta({ ...about("Hooks of the bdk plugin."), examples: [{ "subagent-git": true }] }),
  })
  .prefault({});

export type Settings = z.infer<typeof SettingsSchema>;

/** The `default` layer: every key at its default. */
export const DEFAULTS: Settings = SettingsSchema.parse(undefined);
