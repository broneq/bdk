# Contributing to BDK

BDK v3 is built on `main`. This guide is how to develop it: the way of working from an issue to a merged pull request, the repository layout, how to add a skill, an agent or a `bdk` command, and how to test a change. Why the repository is laid out and released this way is [ADR-0002](docs/adr/0002-v3-repo-structure-and-release.md); how the product works is the [Concepts](docs/bdk/concepts/) pages.

## Where conventions live

Each convention is written in one place:

- **`CONTRIBUTING.md`** (this file): every convention a contributor follows, human or agent.
- **`CLAUDE.md`**: what only an agent needs on top: the goal of the v3 line, the current state, the language rule, and the exact `gh` commands and board ids for the steps below (`## SDLC`).
- **`.claude/rules/`**: a working rule for one area of code, loaded only when an agent edits a file under its `paths:` (`bdk-cli.md` for `plugins/bdk/src/` and its tests). It holds what the agent needs at the code site and points here and to the ADRs for the rest.
- **ADRs** (`docs/adr/`): why a decision was made. A convention links its ADR instead of repeating the reasoning.

When a test enforces a convention, the convention names the test, and the test's header comment points back here.

## Way of working

Every piece of work is a GitHub issue, a branch from that issue and one pull request into `main`, in this order. The repository process uses no OpenSpec ([ADR-0005](docs/adr/0005-repository-process-without-openspec.md)), and neither does the `bdk` plugin since [ADR-0028](docs/adr/0028-product-drops-openspec-for-adrs-glossary-c4-and-tracker-specs.md).

1. **Issue.** The issue holds the scope: Goal, Scope, Input, Acceptance signal, Open questions and Dependencies (`None.` when there are none), plus a `Budget` section when the work pays for model runs. It goes into the `v3.0` milestone and onto the `BDK v3` board, and each dependency on an open issue is a GitHub "blocked by" relation.
2. **Branch.** Pick an issue whose blockers are all closed, assign yourself, and create the branch from the issue: `gh issue develop N --base main --name v3/<N>-<slug> --checkout`.
3. **Work.** Code and its tests together (a new skill, agent or `bdk` command as the sections below say); the current state of the product is described by the code, its tests and the Concepts pages. A decision that meets the conditions in ["ADRs"](#adrs) is recorded as an ADR in the same pull request; most work needs none.
4. **Docs.** A change to what a BDK user sees updates the pages that describe it (the `bdk` Guide and Concepts, or the plugin's overview) in the same pull request and regenerates the Reference ("Updating the docs" below).
5. **Gates.** `pnpm docs:reference` and every check PR CI runs ("Checks" below).
6. **Pull request.** One Conventional Commit and one pull request into `main`, merged by rebase once every check is green and no review asks for changes. Its body names the issue (`Resolves #N`), the ADR when there is one, and the gates you ran, and holds `Docs-impact: none - <reason>` when no user docs change.
7. **After the merge.** `Resolves #N` closes the issue. A pull request that resolves an issue only in part names it with `Refs #N` instead, and the issue stays open with a comment on what is left. Delete the branch and its worktree.

## Plugins

Each plugin lives in `plugins/<name>/`: manifest, skills, agents, hooks, `bin/`, CLI source and tests, evals. The directory name is the plugin name, the release-please component and the tag prefix (`bdk--v3.0.0`). Every plugin works alone; plugins never import from each other. Node only, no Python. `dist/` is never committed: `pnpm build` makes it locally, and the release job builds the released plugin and writes it to the `release` branch.

A new plugin directory is added in the same PR to `release-please-config.json` (`"plugins/<name>": {"component": "<name>"}`), `.release-please-manifest.json` and `.claude-plugin/marketplace.json` (a `git-subdir` entry on `plugins/<name>` at `ref: release`). `tests/release-components.test.ts` fails on a directory missing from the release config, and `tests/marketplace.test.ts` on an entry whose path or manifest name does not match. `plugin.json` `version` is the only version of a plugin; release-please bumps it.

A plugin's CLI is called as `bin/<cli>`, a shell launcher that resolves its own path and runs `node ../dist/<cli>.mjs`. Hooks call `node "${CLAUDE_PLUGIN_ROOT}/dist/<cli>.mjs"` instead, with the placeholder quoted: `bin/` is not on a hook's `PATH`, and `claude plugin validate --strict` rejects an unquoted `${CLAUDE_PLUGIN_ROOT}`.

A plugin's `.claude-plugin/plugin.json` keeps the layout release-please writes: it is byte-equal to its parsed content as `JSON.stringify(parsed, null, 2)` plus one newline, and `.prettierignore` skips it, so a release PR changes only its `version` line. No plugin holds a `version.txt`: release type `simple` would bump it as a second version. `tests/release-components.test.ts` checks both.

Every plugin uses the root toolchain: no lint, format, test or commit config, no lockfile and no `.github/` under `plugins/<name>/` (`tests/plugin-toolchain.test.ts`). The root ESLint, Prettier, `pnpm typecheck` and one Vitest suite (`vitest.config.ts`) cover it; a plugin adds a `vitest.setup.ts` for a step that runs once before the suite (the kit builds its bundles) and a per-glob coverage threshold in the root config (the kit's 90/90/90/85). A test hook gets the same timeout as a test; a hook that needs more passes its own limit. A plugin's own agent guidance goes in `plugins/<name>/.claude/CLAUDE.md`, never at the plugin root, which strict validation rejects.

### Importing a plugin repository

A plugin that lived in its own repository joins with its history and its version line (`git-identity` and `bdk-skill-kit` came this way, #175):

1. Rewrite a clone with `git filter-repo --to-subdirectory-filter plugins/<name>`, in the same run rewriting `#N` in messages to `broneq/<old>#N`, rewording subjects that are not Conventional Commits, and renaming tags with `--tag-rename v:<name>--v`.
2. Seed `.release-please-manifest.json` with the last released version (equal to `version` in its `plugin.json`) and keep the old pre-1.0 bump rules in `release-please-config.json`, so release-please continues from that tag and its changelog lists only later commits.
3. Merge with `--allow-unrelated-histories` and merge the PR with a merge commit, not a squash; push the tags after the branch.
4. Replace the old repository's README with a pointer to `plugins/<name>/` here, then `gh repo archive` it.

## Adding a skill

A skill is a block: one job, author, verifier, decider or orchestrator, never two at once. An author writes, a verifier checks, an orchestrator only composes blocks; each block runs alone and has its own eval cases ([ADR-0003](docs/adr/0003-v3-architecture-skills-first.md)). Logic lives in skill text; the `bdk` CLI only computes or saves, never decides the order of the work.

1. **Write it with `/skill-creator`**, a new skill or a rewritten one. v2 skills (`main`, tag `v2.7.0`) and the draft skills (`draft/v3-1`) are input to read, not text to copy; read `docs/v3-draft1/` before designing anything new.
2. **Lay it down** as `plugins/<plugin>/skills/<name>/SKILL.md`, with longer material in files next to it. The frontmatter holds `name` (the directory name) and a `description` that says what the skill does and then when to use it (`Use when ...`; the plain-skill plugins use `Load it when|before ...`, see below). Keep it short: Claude Code lists every skill with its description in one listing of a fixed budget, and over it skills lose their description and are routed by their name alone; `tests/skill-listing.test.ts` keeps the descriptions of all plugins within 21000 characters (#529). Say what the skill does in one clause and spend the rest on when to use it; how it works belongs in the body. `description-shape` holds that shape for every plugin but `bdk`, whose descriptions carry the routing of the workflow: at most 250 characters and no list of more than four short items, with the exceptions named in `skill-check.config.ts`. A `bdk` skill also holds `allowed-tools`, as narrow as its commands (["Commands in skills and agents"](#commands-in-skills-and-agents)), and, when it reads the configuration, the `` !`"${CLAUDE_PLUGIN_ROOT}/bin/bdk" config show` `` block at its top, which needs the grant `Bash(${CLAUDE_PLUGIN_ROOT}/bin/bdk *)` like every other `bdk` call. Examples: `skills/triage/SKILL.md` (a main-thread block) and `skills/verify-plan/SKILL.md` (a block with its own agent and its step 0, ["Adding an agent"](#adding-an-agent)).
3. **Start as a plain skill with an eval case** (["Evals"](#evals), "Write a case" in the plugin's eval README). A case builds its workspace from a shared fixture in `evals/fixtures/`, each described in its header comment; a `bdk` block that reads the configuration needs a configured project, such as `tiny-ledger-bdk.sh`. A CLI helper, hook or workflow comes only when an eval or a measurement shows a concrete problem; the issue and the PR name that problem.
4. **Check it.** `pnpm check` runs `skill-check --strict` over every plugin's skills and agents (`tests/skill-check.test.ts`, config `skill-check.config.ts`) and the free load of every eval case (`tests/eval-suites.test.ts`). While writing, `/bdk-skill-kit:skill-check` gives the same findings in the session.
5. **Measure it.** A `bdk` block is admitted by its with/without run; a plain-skill plugin's skill by its record in `evals/RESULTS.md` (["Evals"](#evals)).
6. **Document it.** A skill changes what a user sees, so its PR updates the Guide or Concepts pages that describe its flow (a new step, exit or file of a flow; the Guide pages that list commands, such as `docs/bdk/guide/workflow.md`), an orchestrator or a block that starts its own agent also its section and diagram in `docs/bdk/concepts/orchestrators.md`, and `pnpm docs:reference` adds it to the Reference (["Updating the docs"](#updating-the-docs)).
7. **Try it** in a separate test project (["Trying a change"](#trying-a-change)), never inside this repository.

In the plain-skill plugins (`bdk-craft`, `bdk-explain`) a skill ships only with an `admitted` row in its plugin's `evals/RESULTS.md`, and its description keeps the `Load it when|before ...` trigger the measurement ran with ([ADR-0025](docs/adr/0025-plain-skills-ship-on-eval-evidence.md)); `skill-check.config.ts` allows that trigger for those plugins only.

## Adding an agent

An agent is a subagent a block starts with the `Agent` tool; the block's skill holds the work, the agent file only who the agent is and what it may touch. A new agent comes with the skill it runs. The caller starts it in the foreground with the prompt `Run the skill bdk:<block> ...`, the agent loads that skill with `Skill`, and a block typed in the main thread starts its own agent first, in a step 0 ([ADR-0023](docs/adr/0023-agent-block-starts-its-own-agent.md), which also names the review agents that preload their skill instead).

1. **The file** `plugins/bdk/agents/<name>.md`: frontmatter `name` (the file name), a `description` that names the skills that start it, its default `model` (the roles table of `docs/bdk/concepts/agents.md` shows the defaults of agents of the same role) its `tools`, as few as the job needs, and `skills:` with `command-rules` (and `check-protocol` when it runs a block with a check point; [ADR-0030](docs/adr/0030-agent-protocols-in-preloaded-reference-skills.md)). The body says which skill it runs first, what it may write and what it never does (`agents/verifier.md` is an example). skill-check checks it with the skills.
2. **A `models` role.** Every agent is a role of the `models` setting, so a team can set its model and effort: add the name to `MODEL_ROLES` and to the `models` description in `plugins/bdk/src/config/domain/settings.ts`.
3. **The call.** The paragraph of a skill that starts it writes `subagent_type: "bdk:<name>"`, passes `model` and `effort` from `models.<name>`, and names `run_in_background` (["Plugin text conventions"](#plugin-text-conventions)).
4. **Docs.** In `docs/bdk/concepts/agents.md`: its row in the roles table, its name in the lists of `models` roles and of blocks with a step 0 when it has one, and the "Who starts whom" diagram. `pnpm docs:reference` lists it in the agents Reference and as a role in the settings Reference.

`plugins/bdk/tests/agent-models.test.ts` fails on an agent that is not a role, a role that is no agent, and a call that does not pass `models.<name>`; `agent-run-mode.test.ts` on a call that does not name `run_in_background`.

## The `bdk` CLI

The working rule for CLI code is `.claude/rules/bdk-cli.md`; the decisions behind it are [ADR-0009](docs/adr/0009-cli-vertical-slices.md) (slices) and [ADR-0010](docs/adr/0010-cli-output-contract.md) (output contract).

- **A new command** needs a recorded problem that an eval or a measurement showed ([ADR-0003](docs/adr/0003-v3-architecture-skills-first.md)). A new verb goes into its group's slice; a new group is a new slice under `plugins/bdk/src/` plus its row in `src/slices.ts`, with the reason in `why`.
- **Help and the Reference come from the declaration.** A command's help is generated from its declaration in the slice, so `pnpm docs:reference` regenerates the CLI Reference after any change to a command.
- **A `boundaries/*` lint failure is fixed by fixing the import.** Inline `eslint-disable` comments have no effect under `plugins/bdk/src/`.
- **Tests.** Every command's `--json` output is parsed with its zod schema in the slice's tests. One end-to-end test of the built launcher, `plugins/bdk/tests/cli.test.ts`, builds into a temporary directory, because `pnpm check` runs the tests before `pnpm build`.
- **Pack rules.** A new rule under `plugins/bdk/rules/` names its measurement in `measured`, pointing at a report row; `plugins/bdk/tests/rule-pack.test.ts` fails otherwise ([ADR-0012](docs/adr/0012-rule-pack-admission-by-measurement.md)).

### Plugin text conventions

Each is held by a test:

| Convention | Why | Test |
|---|---|---|
| No file a skill, agent or the CLI writes is named `REPORT*.md`, `SUMMARY*.md`, `FINDINGS*.md` or `ANALYSIS*.md` | the host refuses a subagent's write to such a file, and every BDK block may run as a subagent | `plugins/bdk/tests/refused-names.test.ts` |
| Every paragraph that starts a `bdk:<agent>` names `run_in_background` | a host that gets no value may start the agent in the background, and a lead that waits for a background worker polls for minutes; only a `bdk:lead` started with `execution.lead: background` runs in the background | `plugins/bdk/tests/agent-run-mode.test.ts` |
| Every agent preloads `command-rules`, and the agent of a skill that points to `check-protocol` preloads it; no other skill copies the check protocol | a protocol many blocks share is written once and reaches every agent that runs it (ADR-0030) | `plugins/bdk/tests/shared-protocols.test.ts` |
| Every agent file is a `models` role | a team can set the model and effort of every agent | `plugins/bdk/tests/agent-models.test.ts` |
| Every settings key has a description | the settings Reference is generated from them | `plugins/bdk/src/config/tests/describe.test.ts` |
| `/bdk:cli` names every command the CLI declares | the skill routes the main session to the read commands | `scripts/cli-skill.test.ts` |

## Commands in skills and agents

A skill or agent runs every `bdk` and `lavish-axi` call as the whole Bash command, the quoted plugin path and every argument written out: no `cd`, `;`, `&&`, pipe, `echo` or shell variable, and no backtick, `$` or backslash in free text such as `--summary`. Files are read with Read, Grep and Glob, not through Bash. The rule lives once, in the reference skill `command-rules` that every agent preloads (`skills:` in the agent file); a block that can run in the main thread keeps one compact sentence of it, because preloading reaches only agents. Never widen a grant or add a hook to fit a command. A verifier whose command is denied returns the denial, not a verdict. Why: [ADR-0024](docs/adr/0024-commands-alone-under-narrow-grants.md) and [ADR-0030](docs/adr/0030-agent-protocols-in-preloaded-reference-skills.md). The eval cases of the review, triage and plan blocks hold the grader `no-denied-call`, and the eval grants stay as narrow as a real session's (`plugins/bdk/evals/README.md`).

## Testing a change

A change is tested in three layers, cheapest first:

1. **Checks** run on every PR and locally with `pnpm check`: tests, lint, types, skill-check, the free load of every eval case, the docs checks. They hold the conventions of this guide.
2. **Trying a change** by hand: the built plugin in a separate test project, the way a user runs it.
3. **Evals** measure whether a skill changes the outcome. They run locally only and are paid, so a run needs a question nothing cheaper answers.

### Checks

Node >= 22.18 and pnpm (the version in `package.json` `packageManager`; `corepack enable` provides it).

```bash
pnpm install
pnpm check        # lint, format check, typecheck, tests, build - the `check` job of PR CI
pnpm format       # rewrite files the format check rejects
pnpm exec claude plugin validate .claude-plugin/marketplace.json --strict
pnpm exec claude plugin validate plugins/<name> --strict   # the `plugins` job, per plugin
pnpm --filter @bdk/docs docs:dev                          # docs site with live reload
```

Commits follow Conventional Commits; the `commitlint` job checks every commit of a PR, and release-please builds versions and changelogs from them. A PR holds one commit and merges by rebase, so the commit reaches `main` as written; commitlint checks the commit, not the PR title. An imported plugin repository is the exception: it merges with a merge commit to keep its history (["Importing a plugin repository"](#importing-a-plugin-repository)).

PR CI runs on Linux and aims at 5 minutes or less. Every job is a required check:

| Job | Workflow | What it runs |
|---|---|---|
| `check` | `pr.yml` | `pnpm lint`, `format:check`, `typecheck`, `test` (which includes `skill-check` over every plugin's skills and agents, `tests/skill-check.test.ts`), `build` |
| `plugins` | `pr.yml` | `claude plugin validate --strict` on the marketplace and on every plugin directory, nothing else |
| `commitlint` | `pr.yml` | every commit of the PR |
| `docs` | `pr.yml` | the VitePress build and the diagram fit check, only when `docs/`, `pnpm-lock.yaml` or `pr.yml` changed; it reports success otherwise |
| `docs-impact` | `docs-impact.yml` | a change to plugin skills, agents, hooks or sources changes a hand-written docs page too, or the PR body says `Docs-impact: none - <reason>` |

Besides each plugin's own tests, `pnpm test` runs the repository tests in `tests/`; among them `tests/conflict-markers.test.ts` fails when a committed file holds a git conflict marker, which a merge can commit past every other check.

`pnpm-lock.yaml` is the one generated file a PR may change, so a dependency change goes in a PR of its own.

### Trying a change

Build first (`dist/` is never committed), then run the plugin from your checkout in a separate test project, never in this repository: a BDK skill run here reads and writes this repository's own files.

```bash
pnpm build
cd <test-project>
claude --plugin-dir <path-to-this-checkout>/plugins/<name>
```

A shared eval fixture (`plugins/bdk/evals/fixtures/<name>.sh`, run in an empty directory) builds a small project to try a `bdk` skill on. Try the change the way a user would: type the skill, follow what it asks, and read what it writes.

### Evals

Skills are measured with `claude plugin eval`, locally only, because every run is paid. How to run the suite and write a case: [`plugins/bdk/evals/README.md`](plugins/bdk/evals/README.md). PR CI loads every case of every plugin's `evals/` for free, at a cost ceiling of zero, and runs each case's scaffold (`tests/eval-suites.test.ts`); a plugin that adds its first case lists the tools its eval README grants in that test.

- **Admission of a `bdk` block.** A block stays only when its `block` cases, run with and without the plugin, score the with-arm above the without-arm (ADR-0003). The PR that adds or changes the block records the `WITH`, `W/OUT` and `Δ` of the measured run, and the eval README keeps the result next to the case.
- **Admission of a plain-skill plugin's skill** (`bdk-craft`, `bdk-explain`): the threshold and the record in the plugin's `evals/RESULTS.md` are [ADR-0025](docs/adr/0025-plain-skills-ship-on-eval-evidence.md); `tests/admitted-skills.test.ts` checks the record against `skills/`.
- **Stage and orchestrator cases.** Every case carries exactly one of the tags `block`, `orchestrator` or `sample`. A block case grades the result (`file_exists`, `regex` or `llm`) and the steps (`tool_used` or `tool_order`); an orchestrator case runs one arm and grades the order of its blocks with `tool_order` and the files it writes with `file_exists` (a `writes-nothing` case grades a trace `regex` instead). `plugins/bdk/tests/evals.test.ts` checks the tags and graders.
- **No network in a run.** A run has its own `HOME` and no GitHub credential. A case that needs GitHub uses the offline `gh` stand-in `plugins/bdk/evals/fixtures/bin/gh`, which answers issues, pull requests, reviews and the repository from files under `.git/bdk-eval/` of the workspace, and a case that pushes gets a bare remote inside the workspace (`.git/bdk-eval/remote.git`). A new `gh` call a skill makes is added to the stand-in and its tests first.
- **Paid runs.** An issue that pays for runs has a `Budget` section, and the PR that reports a paid measurement records the total cost and machine time of every paid run, probe, failed and repeated runs included, or names each run whose cost is unknown. The rest of the rules are the eval README's "Before a paid run".

## Docs site

`docs/` is a VitePress site with a home page (`docs/index.md`, drawn by `docs/.vitepress/theme/home/HomePage.vue`) and one section per plugin: `docs/bdk/` holds the Guide, Concepts and Reference of `bdk`, and `docs/<plugin>/` holds an overview (`index.md`) and a Reference (`reference.md`) for every other plugin. The Reference pages are generated by `pnpm docs:reference` and never edited by hand. The `docs` job builds it on PRs that touch it; `.github/workflows/docs.yml` deploys it to GitHub Pages from `main` only.

- One site for the release on `main`; no pages per version.
- Why the Reference is committed, an exception to ADR-0002, is [ADR-0026](docs/adr/0026-reference-generated-and-committed.md). `scripts/docs-reference.test.ts` fails `pnpm check` on a page that differs from the sources and names the command; after parallel PRs conflict on it, regenerate, never merge the text by hand.
- Every plugin has its own sidebar and an entry in the Plugins menu. A new page is added to its plugin's declared order in `docs/.vitepress/site.ts`, and a new plugin gets an entry there and a card on the home page; `sidebar.test.ts` fails on a published page no sidebar lists.
- The ADRs (`docs/adr/`), the notes for agents (`docs/agents/`) and `docs/v3-draft1/` stay in the repository but off the site (`OFF_SITE` in `docs/.vitepress/repo-links.ts`): a relative link into them becomes a GitHub link, and a link to a file that does not exist there fails the build.
- The styling is the Broniszewski design system: an unchanged copy of its tokens in `docs/.vitepress/theme/design-system/`, updated as its README says. Fonts are self-hosted; the site loads nothing from another host.

### Updating the docs

A change to what a BDK user sees (a skill, agent, hook, `bdk` command, settings key, or the flow between them) updates the docs in the same PR:

- the `bdk` Guide and Concepts pages, or the plugin's overview page, that describe it, prose, tables and diagrams; a change that adds, removes or reorders a step, exit, command, settings key, file or agent of a flow redraws every diagram that draws that flow;
- the Reference, regenerated with `pnpm docs:reference`;
- every orchestrator and every block a user types that starts its own agent has a section with its diagram in `docs/bdk/concepts/orchestrators.md`, and its skill is listed in that page's Sources.

Write names in the forms the name check reads: a skill as `/bdk:<name>`, an agent as `bdk:<agent>` or a link to its Reference entry, a command as `bdk <group> <verb>`, a settings key by its full dotted path, a rule of the pack by its id (`BDK-CQ-1`). `scripts/docs-names.test.ts` fails `pnpm check` on a hand-written page, prose or diagram, that names one that does not exist, with the page, the line and the name.

The `docs-impact` job (`.github/workflows/docs-impact.yml`, rule in `scripts/docs-impact/rule.ts`) fails a PR that changes `plugins/*/skills/`, `agents/`, `hooks/` or `src/` and no page under `docs/bdk/guide/` or `docs/bdk/concepts/` and no plugin overview `docs/<plugin>/index.md`, unless the PR body holds a line `Docs-impact: none - <reason>`. A change to a Reference page does not count. The job runs again when the body is edited.

### Mermaid diagrams

The site sets one Mermaid layout for every diagram (`docs/.vitepress/theme/mermaid-diagram.ts`), so the rules below hold on every page:

- Automatic wrapping is off for flowcharts and sequence diagrams: a label breaks only where its author writes `<br/>`. A label line (split at `<br/>`, an HTML entity counted as one character) holds at most 40 characters.
- No block sets its own configuration: an `init` or `initialize` directive, a `config:` frontmatter, or wrapping turned on in a sequence diagram fails `pnpm check`. So does a block that does not parse (`docs/.vitepress/mermaid-parse.test.ts` names the page and the block's line).
- At 1280 px every diagram renders at 0.8 of its natural width or more (labels at 11.2 px or larger) and its frame does not scroll sideways; at 390 px no diagram is a left-to-right chain. A drawn label shows the lines its source has, and a block label stays inside its block.
- Flowcharts are laid out by ELK, Mermaid's default, with unaligned node placement (`elk.nodePlacementAlignment: "NONE"`): the default alignment draws edges that jog before their arrowheads and puts one label of a two-way pair of edges on the other edge. Where ELK spreads the edges into one node over its side, `docs/.vitepress/theme/edge-ends.ts` straightens each that still steps sideways just before its arrowhead, when the straight run still meets the node and crosses no other edge. No flowchart edge steps less than 40 px sideways in its last 30 px (a wider bend there is an elbow from a node off to the side), and no edge label covers a different edge.
- The `docs` job checks the fit on the built site in Chromium (`docs:diagram-fit`, `docs/.vitepress/diagram-fit.ts`): it fails a diagram below 0.8, one whose frame scrolls, one whose label lines differ from its source, a flowchart edge that jogs before its arrowhead, an edge label that covers another edge, and a diagram it cannot measure, and names the page, the block's line and the widest width that fits. Run it locally after `pnpm --filter @bdk/docs docs:build`.

A diagram that does not fit, or whose edges the check flags, is redrawn (top to bottom instead of a long chain, fewer nodes per row, shorter labels, a loop drawn another way), never configured to fit.

## ADRs

A decision is recorded as an ADR only when it meets all three conditions: it is hard to reverse, it is surprising without context, and it is the result of a real trade-off. Most work needs none. An ADR lives in `docs/adr/`, numbered on from the highest existing one (`NNNN-<slug>.md`, its H1 `# ADR-NNNN: <title>`), with MADR-style sections (Context and Problem Statement, Decision Drivers, Considered Options, Decision Outcome). Its frontmatter:

```yaml
---
status: accepted # proposed, accepted, rejected, deprecated or superseded by ADR-NNNN
date: 2026-10-29
decision-makers: broneq
enforced-by: # repository paths of the tests, lint configs or CI workflows that check it, or `none`
  - tests/release-components.test.ts
measured-by: # optional: the paid eval cases that measure it, plugins/<name>/evals/<case>
  - plugins/bdk/evals/judge-levels
---
```

`enforced-by` lists only checks that run on every PR. An eval case runs only when someone pays for it, so it goes in `measured-by`, never in `enforced-by`; a decision held by eval cases alone has `enforced-by: none`.

`tests/adr-format.test.ts` (run by `pnpm check`) fails:

- a `.md` file in `docs/adr/` whose name is not `NNNN-<slug>.md`, and two ADRs with the same number;
- an ADR without `status`, `date`, `decision-makers` or `enforced-by`, a `status` outside the set above, and an H1 whose number is not the file's;
- an `enforced-by` path that does not exist or is an eval case;
- a `measured-by` entry that does not exist or is not an eval case directory;
- a `{TBD}` placeholder left in any ADR.

## Releases

Releases run from `main` only (`.github/workflows/release.yml`). release-please in manifest mode, release type `simple`, opens one release PR per plugin; an `extra-files` updater writes the version into `.claude-plugin/plugin.json`, and tags are `<plugin>--v<version>`. Release PRs and tags are created with a GitHub App token, so they trigger PR CI.

When a release is created, one `publish` job (`scripts/publish-plugin.ts`) handles every released plugin in turn, never as a matrix, and the workflow's `concurrency: release` never cancels a running release. For each plugin it checks out the tag, builds it, copies the plugin without its development files (`src/`, `tests/`, `evals/`, `node_modules/`, `tsconfig*.json`) into a snapshot, checks that `plugin.json` names the tag's plugin and version, runs `claude plugin validate --strict` on it, compares `bin/<cli> --version` with the tag, and replaces only `plugins/<name>/` on the `release` branch in one fast-forward commit. A failed plugin leaves the branch unchanged. A ruleset on `release` lets only that App push and refuses deletion and non-fast-forward pushes.
