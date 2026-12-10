# Blocks and agents - who writes, who checks, who composes

One block, one job: an author block writes, a verifier block checks, an orchestrator or a lead composes. This page shows which agent runs which block and on which model.

Notation in the diagrams: see the [glossary](./glossary.md#notation-in-the-diagrams).

## Who starts whom

The main thread (an orchestrator, or a block a user typed) starts leads and single agents; a lead starts workers as foreground `Agent` calls. Every `Agent` call a BDK skill makes names its run mode: `run_in_background: false` for an agent the caller waits for, so the host never starts a worker in the background and a lead never waits on one by polling; only a lead started under `execution.lead: background` gets `run_in_background: true`. A block that runs in the main thread is called with the `Skill` tool.

The host nests subagents at most three levels under the main thread. BDK uses two: a lead (level 1) and its workers (level 2). Only `bdk:lead` starts agents; a worker runs its block itself and starts none, so the third level stays free.

```mermaid
flowchart TB
  O["orchestrators<br/>(main thread)"]
  O -->|"Skill"| MB["main-thread blocks"]
  O -->|"Agent"| AG["explorer, sonnet (setup, code, product, UI)<br/>intake, haiku<br/>ui-designer, opus<br/>designer, opus<br/>planner, session model<br/>verifier, opus<br/>judge, fable (plan)"]
  D["/bdk:diagnose-run<br/>(main thread, step 0)"]
  D -->|"Agent"| AN["analyst, sonnet"]
  O -->|"Agent, background"| LEADS
  AG ~~~ LEADS
  subgraph LEADS["leads"]
    direction TB
    subgraph S1[" "]
      direction LR
      L1["lead:<br/>/bdk:execute-waves"] --> W1["implementer, sonnet<br/>conformer, sonnet"]
    end
    subgraph S2[" "]
      direction LR
      L2["lead:<br/>/bdk:review-round"] --> W2["reviewer, sonnet<br/>comment-auditor, sonnet<br/>verifier, opus<br/>e2e-tester, sonnet<br/>integration-reviewer, opus<br/>judge, fable"]
    end
    subgraph S3[" "]
      direction LR
      L3["lead:<br/>/bdk:pr-review-round"] --> W3["reviewer, sonnet<br/>integration-reviewer, opus<br/>judge, fable"]
    end
    S1 ~~~ S2 ~~~ S3
  end
  style S1 fill:transparent,stroke:transparent
  style S2 fill:transparent,stroke:transparent
  style S3 fill:transparent,stroke:transparent
```

`bdk:reviewer`, `bdk:integration-reviewer`, `bdk:comment-auditor`, `bdk:judge` and `bdk:e2e-tester` have their skill preloaded through the `skills:` frontmatter; the other agents call the skill their prompt names with the `Skill` tool. Every agent also preloads `command-rules`, the form its Bash commands take (each command alone, no `$` or backtick in free text, files read with Read, Grep and Glob), and `bdk:implementer`, `bdk:conformer` and `bdk:lead` preload `check-protocol`, how a check point is planned, run and recorded. Neither is a command you type; each block points to them instead of repeating them ([ADR-0030](../../adr/0030-agent-protocols-in-preloaded-reference-skills.md)). A block with an agent of its own (`/bdk:intake`, `/bdk:explore-project`, `/bdk:recon`, `/bdk:explore`, `/bdk:explore-product`, `/bdk:explore-ui`, `/bdk:design-ui`, `/bdk:design-architecture`, `/bdk:verify-design`, `/bdk:plan-explore-check`, `/bdk:plan-draft`, `/bdk:verify-plan`, `/bdk:judge-plan`, `/bdk:implement-part`, `/bdk:conform-part`, `/bdk:repair-wave`, `/bdk:spec-conformance`, `/bdk:diagnose-run`) starts that agent when it runs in the main thread, instead of doing the work (its step 0), so the author never checks its own work. `/bdk:diagnose-run` has no orchestrator: you type it, and its step 0 starts `bdk:analyst`. `/bdk:review-group`, `/bdk:review-integration`, `/bdk:comment-audit`, `/bdk:judge` and `/bdk:e2e-check` have no step 0: in a round the lead starts their agents, and typed by a user they run in the main thread, like the main-thread blocks of the table below. Why blocks reach their agents this way: [ADR-0023](../../adr/0023-agent-block-starts-its-own-agent.md).

## Roles

| Block | Role | Runs on (default model) | Writes | Reads |
|---|---|---|---|---|
| `/bdk:intake` | author (copy of the issue) | `bdk:intake` (haiku) | `## Proposal` of `R/issue.md`, `R/source/issue.md` (through `bdk tracker fetch`, or the intent), `R/scope-log.md` | the issue or the intent, the project's naming rule |
| `/bdk:explore-project` | author (project map) | `bdk:explorer` (sonnet) | `.bdk/runs/setup/project-map.md` | rules and hooks, manifests, scripts, test and CI configs |
| `/bdk:recon` | author (facts on AC) | `bdk:explorer` (sonnet), started by `/bdk:design` beside the other explorers | `R/explore/design-recon.md` | proposal, source, code |
| `/bdk:explore` | author (map) | `bdk:explorer` (sonnet) | `R/explore/design-code.md`, an answer per follow-up question `R/explore/followup-NN.md` | proposal, recon, code |
| `/bdk:explore-prior-art` | author (prior art) | `bdk:explorer` (sonnet), started by `/bdk:design` beside the other explorers | `R/explore/design-prior-art.md` | proposal, recon, code, git history, manifest |
| `/bdk:explore-product` | author (product record) | `bdk:explorer` (sonnet) | `R/explore/design-product.md` | proposal, the product run as `tools.e2e` says |
| `/bdk:explore-ui` | author (UI map) | `bdk:explorer` (sonnet) | `R/explore/design-ui.md` | proposal, the screens' code, the running page with a `browser` item |
| `/bdk:design-ui` | author (user experience) | `bdk:ui-designer` (opus) | `## User experience` of `R/issue.md`, mockups `R/design/ui/*.html`, the grilling record `R/design/grilling-ui.md` | proposal, UI map, code map, product record, last `verify-N.md` |
| `/bdk:design-architecture` | author | `bdk:designer` (opus) | the AC under `### Acceptance` when missing or vague (grilled), `## Acceptance scenarios` and `## Key decisions` of `R/issue.md`, a proposed split `R/design/split.json`, the grilling record `R/design/grilling.md` | proposal, user experience, explore map, prior art, product record, UI map and follow-up answers, ADRs, glossary, last `verify-N.md` |
| `/bdk:verify-design` | verifier | `bdk:verifier` (opus) | `R/design/verify-N.md` | the issue, explore map and product record, code |
| `/bdk:plan-explore-check` | author (explore check) | `bdk:explorer` (sonnet) | `R/plan/explore-check.md` | explore index, the issue |
| `/bdk:plan-draft` | author | `bdk:planner` (session's model) | `R/plan/parts/NN.md`, `R/checklist.md`, `R/plan/overview.md`, after a failed pass `R/plan/fixed-N.md` | the issue, explore index and its files, code, last `verify-N.md` |
| `/bdk:verify-plan` | verifier | `bdk:verifier` (opus), one per share | `R/plan/verify-N/<share>.md` | its parts or the whole plan, the issue, code |
| `/bdk:judge-plan` | judge | `bdk:judge` (fable) | `R/plan/verify-N.md` | the share reports of the pass, parts, the issue, code |
| `/bdk:execute-waves` | lead | `bdk:lead` (sonnet) | `R/state.json`, `R/execute/result.md`, commits | parts, worker reports |
| `/bdk:implement-part` | author (code) | `bdk:implementer` (sonnet) | product code and tests, `R/execute/part-NN.md` | part, the issue, rules, `CLAUDE.md` |
| `/bdk:conform-part` | verifier that fixes without changing behaviour | `bdk:conformer` (sonnet) | `R/execute/conform-NN.md`, behaviour-neutral edits | diff, rules, instructions, tasks |
| `/bdk:repair-wave` | author | `bdk:implementer` (sonnet) | the files of a wave's parts, `R/execute/wave-N.md` | red wave check, the wave's parts and diff |
| `/bdk:review-round` | lead | `bdk:lead` (sonnet) | `round-N/groups.json`, `round.md` | worker replies |
| `/bdk:review-group` | verifier | `bdk:reviewer` (sonnet) | finding events | group files, part, scenarios, review rules, project instructions |
| `/bdk:review-integration` | verifier | `bdk:integration-reviewer` (opus) | finding events | whole Change, group findings |
| `/bdk:comment-audit` | verifier | `bdk:comment-auditor` (sonnet) | finding events | the comments the round adds (`bdk git comments`), `BDK-CQ-4`, the code around them |
| `/bdk:e2e-check` | verifier | `bdk:e2e-tester` (sonnet) | `R/review/round-N/e2e/` (`R/e2e/` alone), finding events | the proposal, the running product |
| `/bdk:judge` | verifier | `bdk:judge` (fable) | level events, `round-N/review.md` | findings, code, scenarios, cited rules and instructions |
| `/bdk:triage` | decider | main thread | decision events, `review.md` refresh | judged findings |
| `/bdk:plan-fixes` | author | main thread | `round-N/fixes/parts/NN.md`, `fixes/index.md` | fix decisions, code |
| `/bdk:spec-conformance` | verifier | `bdk:verifier` (opus) | `R/close/spec-conformance.md`; in a review round (`--round`) `round-N/spec-conformance.md` and finding events | the issue, diff, E2E results (not in a round) |
| `/bdk:diagnose-run` | verifier (of a finished run) | `bdk:analyst` (sonnet) | `R/diagnostics.md` | run files, host transcripts through `bdk diagnostics report` |
| `/bdk:diagnose-bug` | author | main thread | fix Change (`R/issue.md`, `R/plan/parts/01.md`, its issue), `R/debug/*.md` | bug report, product, code |
| `/bdk:commit` | tool | main thread | git commits | diff, commit convention |
| `/bdk:adr` | tool | main thread | one ADR file | design decision or text |
| `/bdk:glossary` | author | main thread | the glossary at `docs.glossary` | settled terms, the glossary, code |

The model and effort of each agent can be overridden with `models.<role>.model` and `models.<role>.effort`, where the role is the agent's name (`lead`, `intake`, `explorer`, `ui-designer`, `designer`, `planner`, `verifier`, `implementer`, `conformer`, `reviewer`, `integration-reviewer`, `comment-auditor`, `e2e-tester`, `judge`, `analyst`); every stage that starts the agent passes them, so `models.intake` sets the intake of `/bdk:plan` and `/bdk:design` alike, and `models.verifier` sets the verifier of `/bdk:design`, `/bdk:plan`, every review round and `/bdk:close` alike. See [CLI, configuration and hooks](./cli-config-hooks.md#configuration-bdk-settings-yaml).

`/bdk:review-group`, `/bdk:review-integration`, `/bdk:judge`, `/bdk:triage` and `bdk:verifier` run each `bdk` call as a Bash command of its own, with every argument written out: no `cd`, `;`, `&&`, pipe or shell variable around or inside it. The permission rule `/bdk:setup` writes for `bdk` matches only that form; a compound call, or one with a variable in an argument, is refused or asks you. The review blocks under `--workdir` (a pull request reviewed in its own worktree) run `cd <worktree> && bdk ...`, which the skills grant. Why BDK fits its commands to narrow grants, never the grants to its commands: [ADR-0024](../../adr/0024-commands-alone-under-narrow-grants.md).

## The tools `/bdk:commit` and `/bdk:adr`

Both run in the main thread without a BDK configuration, and both follow your project's convention before their own default.

- `/bdk:commit` writes the message in the first convention it finds: a commitlint configuration, the commit section of `CONTRIBUTING.md`, then the subjects of the last 20 commits; Conventional Commits otherwise. It adds no `Co-Authored-By`, tool or agent line unless that convention shows one. It commits exactly what is staged; with nothing staged, it stages by path the changes and the new files they use, never with `git add -A` or `git add .`, leaves out files that look like secrets or local artefacts (`.env*`, keys, logs, build output) and lists them, and splits unrelated changes into one commit each. It never passes `--no-verify`, never amends unless asked and never pushes; a hook that rejects for a reason other than the message stops it with the hook's output.
- `/bdk:adr` records a decision only when it is hard to reverse, surprising without context and the result of a real trade-off. It writes one record where `docs.adr.*` points: in the `modules` layout `global/` for a system-wide decision and the module's directory for a decision of one module, numbered one above the highest across all of them. The record starts with BDK's frontmatter (`status`, `date`, and `governs`, `issues`, `supersedes` when they apply); its body follows your records' format when you have some, otherwise the minimal template: one to three sentences, with Considered Options and Consequences only when they add something. It takes a free-form decision or one the design stage hands over (written as `proposed`). When the new record replaces one in force, it sets only that record's `status: superseded` and `superseded_by`. Then it runs `bdk adr index`. It commits nothing.

## The glossary `/bdk:glossary`

`/bdk:glossary` keeps your project's domain glossary at the path [`docs.glossary`](/bdk/reference/settings#docs-glossary) names: a `GLOSSARY.md` for one context, or a `GLOSSARY-MAP.md` that lists the glossary of each context. It records the terms a conversation settled, each in bold with a definition of one or two sentences and the words to avoid under `_Avoid_`, and only domain terms: a general programming concept or an implementation detail (a file, a cache, a retry) stays out. It creates the file only when the first term is settled. Before it writes, it calls out a term used against the glossary: an avoided word, a defined term used in another meaning, a new name for a defined concept, or a statement the code contradicts. It asks you about each conflict; when it cannot ask, it leaves the conflicting entry as it is, writes new terms in the glossary's words and reports the conflict as an open question. It commits nothing. The format follows Matt Pocock's `domain-modeling` skill ([ADR-0028](../../adr/0028-product-drops-openspec-for-adrs-glossary-c4-and-tracker-specs.md)).

## Compose your own

Every block runs alone, so a team can change the flow without changing BDK:

- **Your own orchestrator**: a project skill (`.claude/skills/<name>/SKILL.md`) that calls BDK blocks with the `Skill` tool or starts BDK agents with the `Agent` tool, in the order your team works. A block reads the same run files whoever calls it.
- **Your own rules**: rules declared under `rules` in the settings join the [rule pack](./rules.md), and `enabled: false` switches a pack rule off.
- **Settings**: commands, gates, budgets and models per [configuration layer](./cli-config-hooks.md#configuration-bdk-settings-yaml).
- **A subset of plugins**: each plugin of the marketplace installs and works alone ([install](/bdk/guide/install.md)).

## Sources

- `plugins/bdk/agents/*.md` (frontmatter `model`, `skills`, `tools`)
- `plugins/bdk/skills/*/SKILL.md` (step 0 of each block)
- `plugins/bdk/skills/{commit,adr}/SKILL.md`
- `plugins/bdk/skills/glossary/SKILL.md`, `plugins/bdk/skills/glossary/references/glossary-format.md`
