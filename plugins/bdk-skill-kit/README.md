# bdk-skill-kit

Deterministic checks and authoring guidance for [Agent Skills](https://agentskills.io/specification) and Claude Code subagent files.

- **`skill-check`**, a CLI that validates skill directories and agent files: frontmatter per host profile, size, references, layout, duplicate names and thin CLI-fronting skills. It has no runtime dependencies beyond Node.
- **One skill** for the agent, `skill-check`: when to run the checker and how to read a finding. Writing a skill is Anthropic's process (the Agent Skills best practices and the `skill-creator` skill); the kit checks the result and explains each rule with `skill-check --explain <rule>`.

## Install

### As a Claude Code plugin

The kit is listed in the BDK marketplace:

```text
/plugin marketplace add broneq/bdk
/plugin install bdk-skill-kit@bdk
```

The plugin brings the `skill-check` skill, which runs the bundled CLI from the plugin directory.

### As a project dev dependency

For CI and pre-commit hooks, pin a commit of the `release` branch of [broneq/bdk](https://github.com/broneq/bdk), where each release of the kit lands built under `plugins/bdk-skill-kit/`. The package is not on npm.

```sh
pnpm add -D "github:broneq/bdk#<release-commit>&path:/plugins/bdk-skill-kit"
pnpm exec skill-check --help
```

Releases up to 0.3.0 came from the archived repository `broneq/bdk-skill-kit`, whose tags still install as `github:broneq/bdk-skill-kit#v0.3.0`.

Node 22.18 or newer is required, so that a `skill-check.config.ts` loads without a build step.

## Configure

`skill-check` reads `skill-check.config.ts` (or `.mjs`, `.js`) from the working directory. A target is a set of directories checked with one profile: `claude-code` (the default) accepts the Claude Code fields, and `portable` accepts only the six fields of the Agent Skills standard.

```ts
import { defineConfig } from "bdk-skill-kit";

export default defineConfig({
  targets: [
    { kind: "skills", dirs: ["skills"] },
    { kind: "agents", dirs: ["agents"] },
    { kind: "skills", dirs: [".claude/skills"], plugin: false },
    { kind: "agents", dirs: [".claude/agents"], plugin: false },
    { kind: "skills", dirs: ["craft"], profile: "portable", name: "craft" },
  ],
  rules: {
    "description-front-loaded": "error",
    "require-model": "error",
    layout: ["error", { allowed: ["references", "scripts", "assets", "examples", "evals"] }],
    "unused-files": ["error", { ignore: ["evals/**", "**/*.test.mjs"] }],
  },
  baseline: "skill-check.baseline.json",
});
```

A `dirs` entry is relative to the config file or absolute, so a config kept outside a project can name that project's skills by their absolute path; findings then name files relative to the config file.

A skills dir may sit inside another one, for example `dirs: ["skills", "skills/roles"]`: the outer scan then treats `skills/roles` as a container of skills, not as a skill directory without `SKILL.md`.

A target is a plugin's by default. On agents that means `hooks`, `mcpServers`, `permissionMode` and `initialPrompt`, which plugin agents ignore, are reported; `plugin: false` admits them for agents under `.claude/agents/`. On skills, `plugin: false` makes `name-format` report the names Claude Code reserves outside a plugin, `synced` and `anthropic-skills`.

A rule setting is `"off"`, `"warning"`, `"error"` or `[severity, options]`. A target can override settings with its own `rules`.

`unused-files` reports every file of a skill directory that `SKILL.md` does not reference. Files that belong next to a skill but are not for the model, such as skill-creator's `evals/evals.json` or a test beside its script, are exempted with `ignore`: glob patterns matched against the path relative to the skill directory (`evals/**`, `**/*.test.mjs`). `**` does not match dotfiles, which the scan leaves out anyway. An `ignore` that is not a list, or holds a non-string or empty pattern, exits 2 and names the rule.

`line-limit` and `word-limit` cap the size of `SKILL.md`: at most 500 lines and at most 3000 words by default (`max`). Words are counted as `wc -w` counts them, runs of characters separated by whitespace, over the whole file with its frontmatter; files under `references/` do not count. A project sets its own limit with `max`, and `overrides` of `word-limit` raises it for single skills by name, so an exception stays visible in the config, with a comment giving its reason:

```ts
rules: {
  "word-limit": ["error", {
    max: 1000,
    // The design skill carries the whole interview script; splitting it is tracked separately.
    overrides: { design: 1500 },
  }],
},
```

A `max` or an override that is not a positive integer exits 2 and names the rule.

`description-shape` caps the craft of a description rather than what a host accepts: at most 250 characters (`max`), counting `when_to_use` with it, and no enumeration of more than 4 short comma-separated items (`maxItems`), where a fragment counts as an item of a list when it holds at most 6 words (`maxItemWords`) and the run stays inside one sentence. It is off by default, because how long a description may be, and whether its examples earn their room, is a project's own choice; `description` keeps checking the host's hard cap either way.

`overrides` maps a single skill or agent name to its own character limit, for the few whose trigger clause alone needs the room, so the exception stays visible in the config with a comment giving its reason:

```ts
rules: {
  // `explain`: the trigger clause alone is 226 characters, and the eval measured it.
  "description-shape": ["error", { max: 250, maxItems: 4, overrides: { explain: 340 } }],
},
```

### Project policy rules

Six generic rules encode a project's own choices, so they are off by default and take those choices as options. Enabling one without the options it needs, or with malformed ones, exits 2 and names the rule.

```ts
rules: {
  // `!` blocks: only this whole-line form, and the allowed-tools entries it needs.
  "block-form": ["error", { patterns: ["!`node \"\\$\\{CLAUDE_PLUGIN_ROOT\\}/dist/tool\\.mjs\" ctx [a-z-]+`"] }],
  "block-allowed-tools": ["error", { require: ['Bash(node "${CLAUDE_PLUGIN_ROOT}/dist/tool.mjs" *)'] }],
  // Words or substrings, anywhere or only in code; `allow` exempts skills or agents by name.
  "forbidden-text": ["error", { terms: [
    { words: ["mcp__plugin_acme_"], match: "substring", message: "call the CLI instead" },
    { words: ["make", "jest"], where: "code", message: "name the task, not one stack's command", allow: ["setup"] },
  ] }],
  // Frontmatter that named skills or agents must carry.
  "required-fields": ["error", { entries: [
    { names: ["ship"], field: "disable-model-invocation", equals: true, reason: "only the user starts it" },
    { names: ["execute"], field: "disallowed-tools", includes: ["Edit", "Write", "NotebookEdit"] },
  ] }],
  // `/name` and `subagent_type: name` of the checked skills and agents must carry the namespace.
  "namespaced-refs": ["error", { namespace: "acme" }],
},
```

`body-shape` (`maxLines`, `maxSentences`, `endsWith`) fixes the shape of a body, usually as a target setting on an agents target. `portable-syntax`, on by default, reports `!` blocks and `${CLAUDE_*}` variables in skills of the portable profile.

## Add project rules

A plugin adds rules under its own name, so rule `x` of plugin `acme` is `acme/x`:

```ts
import { definePlugin, defineRule } from "bdk-skill-kit";

const noTodo = defineRule({
  id: "no-todo",
  kinds: ["skills"],
  defaultSeverity: "error",
  check(doc, ctx) {
    doc.lines.forEach((line, i) => {
      if (line.includes("TODO")) ctx.report({ line: i + 1, message: "resolve the TODO", match: line });
    });
  },
});

export default definePlugin({ name: "acme", rules: [noTodo] });
```

List the plugin in the config with `plugins: [acme]`. A rule with `checkProject` instead of `check` runs once over every document of its kinds. A rule that takes options can declare `validateOptions(options)`, returning what is wrong with them or `undefined`; the loader calls it for every enabled rule, so a bad setting exits 2 instead of failing mid-run. A rule that throws stops the run with exit 3 and one line, `skill-check: internal error: rule acme/<id> failed on <file>: <message>`; set `SKILL_CHECK_DEBUG=1` to print the stack trace as well.

## Testing rules

`checkRule` from `bdk-skill-kit/testing` runs one rule in process, through the same parser, option merging and runner as the CLI, so a plugin's unit tests count toward its coverage:

```ts
import { checkRule } from "bdk-skill-kit/testing";

const findings = await checkRule(noTodo, {
  files: { "plan/SKILL.md": "---\nname: plan\n---\n\nTODO: finish\n" },
});
// [{ rule: "no-todo", severity: "error", file: "plan/SKILL.md", line: 5, message: "resolve the TODO", ... }]
```

`files` maps paths relative to one target directory to their contents; the tester writes them to a temporary directory and removes it afterwards. `kind` (`skills` or `agents`, default `skills`) and `profile` (default `claude-code`) set up the target, and `options` merges over the rule's `defaultOptions` like a config setting. It runs both `check` and `checkProject`, and runs a rule that is `off` by default at `error`. The finding's `rule` is the rule's own ID, without the plugin prefix.

## Adopt on an existing tree

A baseline records today's findings so that only new ones fail. It can only shrink:

```sh
pnpm exec skill-check --baseline-init
pnpm exec skill-check --baseline-prune
```

`--baseline-init` refuses to overwrite an existing file. A baseline entry that no longer matches a finding is a `baseline-stale` error until `--baseline-prune` removes it, and prune never adds entries.

## Contract

This is what a consumer can rely on across releases: a release that removes or tightens any of it is a breaking change of the kit. `skill-check --help` is the usage reference, `skill-check --list-rules` prints the rules a config enables, and `skill-check --explain <rule>` prints what a rule checks, why, how to fix a finding and its options. A plugin rule can carry the same text in its `explain` field.

### Invocation and exit codes

```text
skill-check [paths...] [--config <file>] [--portable] [--json] [--strict]
            [--baseline <file>] [--baseline-init] [--baseline-prune]
            [--list-rules] [--explain <rule>] [--version] [--help]
```

Path arguments narrow the per-file rules to those skill directories or agent files; project rules always see every target. `--portable` applies the portable profile to every skills target.

| Code | When |
| --- | --- |
| 0 | no error-severity finding remains after the baseline |
| 1 | an error-severity finding remains, a baseline entry is stale, or, under `--strict`, a warning remains |
| 2 | usage or configuration error: `skill-check: <reason>` on stderr, no findings printed |
| 3 | internal error (discovery, a rule or the checker failed): `skill-check: internal error: <message>` on stderr, naming the rule and file when a rule threw; the stack trace follows only when `SKILL_CHECK_DEBUG` is set |

### Output

Every finding carries a rule ID, a severity (`error` or `warning`), a file path relative to the config root, a 1-based line, a message and a fingerprint that does not depend on the line. Findings are ordered by file, line, rule ID and message.

- Default: one line per finding, `file:line  severity  rule  message`, then a blank line and a summary with the error, warning and file counts and the number of findings the baseline suppressed. With `GITHUB_ACTIONS` set, one workflow annotation per finding as well.
- `--json`: one object `{ version, findings, baseline: { suppressed, stale }, summary: { files, errors, warnings } }` and nothing else on stdout.

### Profiles

| Profile | Skills accept | Agents accept |
| --- | --- | --- |
| `portable` | the six Agent Skills fields: `name`, `description`, `license`, `compatibility`, `metadata`, `allowed-tools` | not allowed (configuration error) |
| `claude-code` (default) | the six fields plus `when_to_use`, `argument-hint`, `arguments`, `disable-model-invocation`, `user-invocable`, `disallowed-tools`, `model`, `effort`, `context`, `agent`, `background`, `hooks`, `paths`, `shell` | `name`, `description`, `tools`, `disallowedTools`, `model`, `maxTurns`, `skills`, `memory`, `background`, `omitClaudeMd`, `effort`, `isolation`, `color`, `experimental`; with `plugin: false` also `hooks`, `mcpServers`, `permissionMode`, `initialPrompt` |

The field lists live in `src/profiles.ts`, with the date and the URLs they were read from.

### Rules

Every generic rule has a seeded-violation fixture under `fixtures/` that fails that rule and no other. Default severities:

| Rule | Kinds | Default |
| --- | --- | --- |
| `frontmatter`, `name-format`, `description`, `fields`, `field-values`, `body`, `absolute-paths`, `model-names`, `arguments-typo` | skills, agents | error |
| `name-matches-dir`, `skill-file-name`, `invocation`, `line-limit`, `word-limit`, `portable-syntax`, `references`, `unused-files`, `layout`, `unique-names`, `cli-front` | skills | error |
| `reasoning-prompts` | skills, agents | warning |
| `description-front-loaded` | skills | warning |
| `description-shape` | skills, agents | off |
| `require-model` | agents | off |
| `block-form`, `forbidden-text`, `required-fields`, `body-shape`, `namespaced-refs` | skills, agents | off (project policy rules, see above) |
| `block-allowed-tools` | skills | off (project policy rule) |

A report can cap its finding at warning (`invocation` reports `agent` without `context: fork` as one). A baseline entry that matches no finding is a `baseline-stale` error.

A skill that declares `metadata.fronts-cli: <command>` is checked by `cli-front`: it fails when the skill sets `disable-model-invocation: true`, exceeds 30 lines (`maxLines`), never names `<command>` with `--help` on one line, or documents usage (more than three flags other than `--help` and `--json`, `maxFlags`, or more than two rows that start with a flag or subcommand, `maxUsageRows`).

The kit ships no prose on how to write a skill: that is Anthropic's Agent Skills best practices and the `skill-creator` skill. The kit checks the result.

## Develop

The kit lives in the [BDK repository](https://github.com/broneq/bdk) and uses its root toolchain. From the repository root:

```sh
pnpm install
pnpm check            # lint, format check, typecheck, tests with coverage, build
pnpm --filter bdk-skill-kit build
```

`dist/` is not committed. The test suite builds it before the tests that run the bundles (`vitest.setup.ts`), and the release job builds it onto the `release` branch. The tests include the self-check: the built CLI over the kit's own `skills/` with `skill-check.config.ts`. Releases are cut per plugin by release-please from Conventional Commits, as tags `bdk-skill-kit--v<version>`; the version lives only in `.claude-plugin/plugin.json`.

A change to the contract (a rule, an option, the output, the exit codes, a profile) updates the "Contract" section above in the same PR, following the repository's SDLC. Why the kit is also a library installed as a git dependency is [ADR-0027](../../docs/adr/0027-skill-kit-library-git-dependency.md).

## License

MIT
