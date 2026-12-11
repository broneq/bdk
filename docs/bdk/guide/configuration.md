# Configuration - layers, the commands that change them, and common settings

BDK reads one configuration, merged from three YAML files over the defaults. Every key, with its type, default and meaning, is in the [settings reference](/bdk/reference/settings).

| Layer | File | For |
|---|---|---|
| `default` | built into the plugin | every key not set anywhere |
| `global` | `~/.config/bdk/settings.yaml` (or `$XDG_CONFIG_HOME/bdk/settings.yaml`) | your preferences in all projects |
| `project` | `.bdk/settings.yaml` | the team's settings, committed |
| `local` | `.bdk/settings.local.yaml` | your settings in this project, git-ignored |

A later layer wins over an earlier one. Lists of items with an `id` (`tools.test`, `tools.e2e`, ...) merge item by item, so a local file can change one command without repeating the others.

## Read and change it

The `bdk` command line ships inside the plugin and is on the `PATH` of Claude Code's Bash tool, not of your own terminal: ask Claude to run these commands, for example "run bdk config show policy". The skill `/bdk:cli` tells Claude which command answers which question (the configuration, where a run stands, what a review round holds), so you can ask in plain words.

| Command | Does |
|---|---|
| `bdk config show` | every value with the layer it came from |
| `bdk config show policy` | one key and the keys under it |
| `bdk config check` | lists each problem of each file by key, with a suggestion for a misspelt key |
| `bdk config set <key> <value>` | writes one key into `.bdk/settings.yaml`; `--layer local` or `--layer global` for the other files |

```text
bdk config set policy.gates.review auto
bdk config set tools.test.vitest.timeout 900
bdk config set models.implementer.model opus --layer local
```

An item of a list is addressed by its `id`: `tools.test.vitest.timeout` is the `timeout` of the `tools.test` item whose `id` is `vitest`. Editing the files by hand works as well; run `bdk config check` afterwards. Every BDK command reads the configuration when it starts, so a change applies to the next command.

## Examples

Each example is a whole `.bdk/settings.yaml` unless it says otherwise; `/bdk:setup` writes the `tools` part for you, so you mostly adjust it. The [settings reference](/bdk/reference/settings) shows each section whole, such as [`policy`](/bdk/reference/settings#policy): every key with what it is for and its default.

### A web app with a browser E2E check

```yaml
languages: [typescript, react]
tools:
  test:
    - id: vitest
      command: pnpm test
      when: [wave, review]
    - id: vitest-related
      command: pnpm vitest related --run {files}
      paths: ["**/*.ts", "**/*.tsx"]
      when: [part]
    - id: playwright
      command: pnpm test:e2e
      when: [review]
  lint:
    - id: eslint
      command: pnpm lint
      when: [review]
    - id: eslint-changed
      command: pnpm eslint {files}
      paths: ["**/*.ts", "**/*.tsx"]
      when: [part]
    - id: tsc
      command: pnpm typecheck
      when: [wave, review]
  build:
    - id: vite
      command: pnpm build
      when: [review]
  e2e:
    - id: web
      start: pnpm dev
      ready: http://localhost:5173
      driver: browser
```

Each item is one command, run in the project root. `{files}` in a command becomes a list of paths from the project root: in a test item, the tests the agent picked for a part (its acceptance tests, the existing tests of the modules it changed, the E2E specs of the flows it touched); in a lint or build item, and in a test item at the wave and review points, the files that changed. With no such file the item is skipped, so a part that picked no E2E spec runs no E2E item. `when` says at which check points the item runs:

| Point | When | On what |
|---|---|---|
| `part` | after each plan part of `/bdk:execute` | test items: the tests the agent picked; lint and build items: the files the part changed |
| `wave` | after each wave of `/bdk:execute`, on the Change branch | what the wave changed |
| `review` | in each review round of `/bdk:auto-review` | the Change against its base branch |

An item without `when` runs at every point. Keep the fast checks of the changed files at `part`, the main test suite and the type check at `wave`, and the slow suites, the whole Playwright suite and the build at `review`; [where execute runs your checks](/bdk/concepts/orchestrators#where-execute-runs-your-checks) shows each point in the flow.

A heavy suite that needs ports, browsers or a database is your project's to run: the agent runs the command as its own Bash call and waits for it. When your test script already guards the machine (a lock, a fixed port per instance, a busy exit), keep that in the script; BDK runs the checks of one Change one after another and never starts the E2E check while a check run is on.

#### Long checks

The agents run each check command themselves, as `<command> </dev/null > <output file> 2>&1` in a Bash call of their own, so the transcript shows your command, its time and its exit code. Two settings in `.claude/settings.json` let such a call through, and `/bdk:setup` writes both:

- the allow rule `Edit(.bdk/runs/**)`, so the write of the output file under `.bdk/runs/` needs no approval, next to the `Bash(<command>)` rule of each command;
- `env.BASH_MAX_TIMEOUT_MS`, when an item's `timeout` is above 600 seconds: the Bash tool ends a call after 600 seconds by default, and this raises its cap. `bdk check prepare` prints a note naming the value when an item's `timeout` is above the cap.

```json
{
  "permissions": { "allow": ["Bash(pnpm test:e2e)", "Edit(.bdk/runs/**)"] },
  "env": { "BASH_MAX_TIMEOUT_MS": "1500000" }
}
```

A command that chains several steps (`pnpm codegen && pnpm build`) writes only its last step's output to the file; make it a project script instead.

`scoped` was removed. An item that still holds it fails `bdk config check`; run `/bdk:setup` again, which rewrites it into two items: the whole command with `when: [wave, review]`, and an `<id>-changed` item with the `{files}` command and `when: [part]`.

### A Python API and a React frontend in one repository

```yaml
languages: [typescript, react]
tools:
  test:
    - id: api
      command: uv run pytest api/tests
      paths: ["api/**"]
      when: [wave, review]
    - id: web
      command: pnpm --dir web test
      paths: ["web/**"]
      when: [wave, review]
  lint:
    - id: ruff
      command: uv run ruff check api
      paths: ["api/**/*.py"]
      when: [review]
    - id: ruff-changed
      command: uv run ruff check {files}
      paths: ["api/**/*.py"]
      when: [part]
    - id: eslint
      command: pnpm --dir web lint
      paths: ["web/**"]
  e2e:
    - id: api
      start: uv run uvicorn api.main:app --port 8000
      ready: http://localhost:8000/health
      driver: http
      env:
        DATABASE_URL: sqlite:///./e2e.db
    - id: web
      start: pnpm --dir web dev --port 5173
      ready: http://localhost:5173
      driver: browser
```

`/bdk:setup` writes these `paths` for you in a repository of several packages: a test or build item gets its package directory (`api/**`), a lint item whose tool reads one file type gets that type in the directory (`api/**/*.py`), and an item that covers the whole repository gets none. `paths` tells each check item which files are its own, with the globs of [rule paths](/bdk/concepts/rules): `*` stays inside one directory, `**` spans any number of them. On a part that changes only `web/src/App.tsx`, the part check runs `eslint` and skips `ruff-changed`, which owns none of the changed files; the result lists it as skipped. On a part that changes `api/app.py`, `ruff-changed` checks only that file, since `{files}` gets just the changed files its `paths` match. An item without `paths` gets every changed file. An item with `paths` and no `{files}` runs its whole command when one of its files changed, and is skipped otherwise; with no changed files at all it runs.

`languages` lists the packs the rule pack has; for Python, declare your own rules under `rules` with `paths: ["**/*.py"]` ([rules](/bdk/concepts/rules)).

### A command-line tool

```yaml
tools:
  test:
    - id: unit
      command: npm test
  e2e:
    - id: cli
      start: npm run build
      ready: node dist/cli.js --version
      driver: cli
```

For `driver: cli`, `start` runs once to its end and `ready` must then exit 0; the tester runs the commands of each path in a fresh directory.

### Team settings and your own

The team commits `.bdk/settings.yaml`; each developer can put personal values in `.bdk/settings.local.yaml`, which is git-ignored:

```yaml
# .bdk/settings.yaml - the team's choices
policy:
  gates:
    review: manual
rules:
  BDK-DP-2:
    enabled: false
  API-1:
    paths: ["src/api/**"]
    text: Every handler parses its request body with the schema in src/api/schemas/.
```

```yaml
# .bdk/settings.local.yaml - one developer
execution:
  lead: foreground
models:
  implementer:
    model: opus
```

A key a later layer sets replaces the earlier value as a whole, except mappings, which merge key by key, and lists of items with an `id`, which merge item by item. So a local `rules` entry such as `BDK-CQ-4: {enabled: false}` switches that one rule off and leaves the team's other rules in force.

### Spend less, or check more

```yaml
# fewer, cheaper runs
models:
  verifier: { model: sonnet }
  integration-reviewer: { model: sonnet }
  designer: { model: sonnet }
execution:
  max-parallel: 3
policy:
  budgets:
    review-rounds: 1
    verifier: 2
```

```yaml
# more thorough
models:
  implementer: { model: opus, effort: high }
  reviewer: { model: opus }
  planner: { effort: xhigh }
policy:
  budgets:
    part-attempts: 4
    review-rounds: 4
plan:
  part:
    max-tasks: 4
hooks:
  subagent-git: true
```

What these settings cost in time and money is on [cost and footprint](./footprint.md).

## Common changes

### Where your docs and issues live

BDK keeps its living documentation (ADRs, the architecture doc, the glossary) and the spec of each change in the issue tracker. [`docs`](/bdk/reference/settings#docs) says where the documents are and [`tracker`](/bdk/reference/settings#tracker) which tracker holds the issues. `/bdk:setup` writes the locations your project already uses and reads the tracker from the `origin` remote; a project that has none of the documents yet keeps the defaults, and BDK creates each one there when a stage first needs it.

```yaml
# ADRs flat in doc/decisions/, the glossary under docs/, issues on GitHub
docs:
  adr:
    dir: doc/decisions
    layout: flat
  glossary: docs/glossary.md
tracker:
  kind: github
  address: acme/ledger
```

With `docs.adr.layout: modules` (the default) system-wide ADRs go into `<docs.adr.dir>/global/` and the ADRs of one module into `<docs.adr.dir>/<module>/`, each directory created with its first record; numbers run across all of them. Every ADR starts with a frontmatter block: `status` (`proposed`, `accepted`, `partially-implemented`, `implemented`, `superseded` or `deprecated`), `date`, and when they apply `supersedes` and `superseded_by` (each naming the other), `governs` (the path globs the decision binds; without it, the whole system), `issues` and `implemented-by`. `bdk adr index` writes the index (`docs.adr.index`) from that frontmatter, so never edit it by hand, and `bdk check prepare` adds `bdk adr check` to your lint checks, which fails on a stale index, a supersession that does not name both records, or an `implemented-by` that contradicts the status. `/bdk:adr` writes a record in this shape and runs `bdk adr index` for you.

A Jira or other tracker needs `address` and `instructions`: how an agent reads, creates and edits an issue, comments, sets the status and creates sub-issues, with the tools your project has (a tracker MCP server, a CLI). To switch with `bdk config set`, set `tracker.instructions` and `tracker.address` first, then `tracker.kind`.

### Run without stopping for decisions

```yaml
policy:
  gates:
    review: auto
  questions: decide-and-record
```

Each stage then runs to its end without asking, deciding open questions with the recommended answer and recording each decision in the Change, which its pull request lists. You still start each stage, and a stage still stops on a blocked part or a spent budget. What each setting skips is on [gates and budgets](/bdk/concepts/gates-and-budgets).

### Design the user experience, or skip it

```yaml
policy:
  design:
    ux: auto # on: every Change; off: never
```

Under `auto` `/bdk:design` designs the screens of a Change that touches the UI (a `browser` item in `tools.e2e`, or a code map that finds components, views or pages the Change changes) with `/bdk:design-ui`, before its architecture. `on` designs them for every Change, also one whose UI the map misses; `off` never runs the UI explorer or `/bdk:design-ui`. The UI designer runs on `bdk:ui-designer`, whose model is `models.ui-designer`.

### Choose models

Each agent runs on its own model and at your session's effort unless `models.<role>` sets another; the role is the agent's name (`explorer`, `designer`, `planner`, `verifier`, `implementer` and so on), and every stage that starts the agent uses it. A role takes `model` (a name or alias such as `opus`, `sonnet`, `haiku`) and `effort` (`low`, `medium`, `high`, `xhigh` or `max`), each optional:

```yaml
models:
  designer:
    effort: xhigh          # think harder on the design
  planner:
    model: sonnet
  implementer:
    model: opus
    effort: high
  reviewer:
    model: sonnet
```

`bdk config check` rejects a role that is not an agent (with a suggestion for a misspelt one) and an effort level Claude Code does not know. A role written as a plain model name (`implementer: opus`) is no longer valid: write `implementer: { model: opus }`. `/bdk:design-architecture` runs on the agent `bdk:designer`, on opus unless `models.designer` sets another: in a measurement it kept the acceptance criteria and found more real alternatives than sonnet at about the same cost per design. `/bdk:plan-draft` runs on `bdk:planner`, on your session's model unless `models.planner` sets another.

The roles and their default models are in the [agents reference](/bdk/reference/agents). [`policy.escalation.model`](/bdk/reference/settings#policy-escalation-model) and [`policy.escalation.effort`](/bdk/reference/settings#policy-escalation-effort) are the model and effort of the last attempt at a part that keeps failing.

### More or fewer retries

```yaml
policy:
  budgets:
    part-attempts: 4
    review-rounds: 2
    verifier: 3
```

### When a part keeps failing: retries and escalation

The execute lead gives each plan part a budget of implementer runs per `/bdk:execute` run, `policy.budgets.part-attempts` (3). A part is run again when its implementer reports a blocker of kind `other` (for example, its checks still red after three runs of their own) or its conformer fails it; the next run reads the failed report. The last run within the budget uses `policy.escalation.model` (`opus`) instead of the implementer's model, and `policy.escalation.effort` when set (else the implementer's effort), so a stronger model gets the hardest case. With `part-attempts: 1` that single run is the last one and already runs on the escalation model.

When the budget is spent, the part is marked `blocked`, later waves do not start, and `execute/result.md` names the reason and the command that unblocks it. Two kinds of blocker skip the retries: a plan defect (`/bdk:plan <change>` fixes it) and a missing tool or environment problem (`/bdk:setup`). A wave whose check stays red after its parts are built gets one repair run, and one more on the escalation model and effort, then blocks too; when two parts contradict each other (`Kind: conflict`), `/bdk:plan <change>` fixes it. Each new `/bdk:execute` run gives the blocked parts a fresh budget; under `policy.questions: stop` BDK asks you whether to retry them now.

```yaml
policy:
  budgets:
    part-attempts: 4       # up to 4 implementer runs per part in one execute run
  escalation:
    model: opus            # the model of the last of them
    effort: high           # and its effort
models:
  implementer:
    model: sonnet          # the model of the runs before it
```

### Plan parts size

[`plan.part.max-tasks`](/bdk/reference/settings#plan-part-max-tasks), [`plan.part.max-files`](/bdk/reference/settings#plan-part-max-files) and [`plan.part.max-bytes`](/bdk/reference/settings#plan-part-max-bytes) bound one part, so one agent can finish it; `bdk plan check` reports a part over a limit.

### Checks in one call

By default the agents run each check command as its own Bash call, so your permission rules and hooks see it and the transcript shows it. Set [`execution.checks`](/bdk/reference/settings#execution-checks) `cli` in your own layer to let `bdk check run` run the lines of a check point in one call: fewer model turns per check, the same results in `.bdk/runs/<change>/checks/`.

```bash
bdk config set execution.checks cli --layer local
```

What you give up: the `Bash(bdk *)` rule then runs your configured commands, so your per-command permission rules and a hook that allows only a wrapper no longer see them, and the transcript shows `bdk check run` instead of each command. That is why only `.bdk/settings.local.yaml` and the global file may hold the key; `bdk config check` reports it in the committed `.bdk/settings.yaml`. The lines of one call share the Bash cap (600 seconds unless `env.BASH_MAX_TIMEOUT_MS` raises it); a check point whose lines take longer falls back to one call per line ([ADR-0045](../../adr/0045-opt-in-check-run-in-one-call.md)).

### Parallel work

[`execution.max-parallel`](/bdk/reference/settings#execution-max-parallel) (10) is how many agents a lead starts at once: the reviewers of a review round, the pull requests `/bdk:pr-review` reviews together, and the parts of a wave the execute lead builds together in your checkout. When your tests share state (one database, a fixed port, a fixed output file), two parts' checks running at once get in each other's way: set [`execution.parallel`](/bdk/reference/settings#execution-parallel) `false`, and the execute lead builds the parts one at a time. [`execution.lead`](/bdk/reference/settings#execution-lead) `foreground` runs the lead agents in your session instead of the background.

### Rules

BDK ships a rule pack that the design, plan, execute and review roles read for their stage and files (`bdk rules for`). [`languages`](/bdk/reference/settings#languages) picks the language rules; [`rules`](/bdk/reference/settings#rules) declares the project's own rules by id, switches single rules off with `enabled: false` and narrows a pack rule's `paths` or `stages` ([rules](/bdk/concepts/rules)).

### Guard git history in subagents

[`hooks.subagent-git`](/bdk/reference/settings#hooks-subagent-git) `true` makes the `PreToolUse` hook deny commands that change git history (commit, merge, rebase, reset, ...) to every subagent except the lead, which commits for them.
