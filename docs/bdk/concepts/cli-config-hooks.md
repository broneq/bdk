# CLI, configuration and hooks - how the helpers serve the skills

The skills hold the logic; the `bdk` CLI computes and saves turns, `.bdk/settings.yaml` steers the stages, and two hooks add context and an optional guard. This page maps them onto the workflow; the full lists are in the reference: [CLI](/bdk/reference/cli), [settings](/bdk/reference/settings), [hooks](/bdk/reference/hooks).

Notation in the diagrams: see the [glossary](./glossary.md#notation-in-the-diagrams).

## The `bdk` CLI

The CLI computes and saves turns; it never decides the order of the work. Each command group is one vertical slice under `src/`, and a slice may import only the slices listed in `src/slices.ts` ([ADR-0009](../../adr/0009-cli-vertical-slices.md)):

```mermaid
flowchart LR
  adr --> config
  arch --> config
  check --> config
  check --> findings
  hooks --> config
  plan --> config
  report --> plan
  rules --> config
  run --> findings
  tracker --> config
  tracker --> plan
  tracker --> run
  diagnostics
  git
```

Which skill calls which command. Every skill that reads the configuration also runs `bdk config show` in its `!` block; `/bdk:commit` and `/bdk:cli` read none. What each command does and its options are in the [CLI reference](/bdk/reference/cli). The main session reaches the read commands through `/bdk:cli`, a thin skill that maps a question to the command and sends work to the stage skill; a test (`scripts/cli-skill.test.ts`) fails when a command is added, renamed or removed without the skill following.

| Command | Called by |
|---|---|
| `bdk config show` | every skill but `/bdk:commit` and `/bdk:cli` |
| `bdk config check`, `bdk config set` | `/bdk:setup` |
| `bdk run status` | `/bdk:design`, `/bdk:plan` (the stale files and publication records of the Change), `bdk:analyst` (`/bdk:diagnose-run`); you, to see where a Change stands |
| `bdk plan check` | `/bdk:plan`, `/bdk:plan-draft`, `/bdk:verify-plan`, `/bdk:plan-fixes`, `/bdk:diagnose-bug`, `/bdk:execute-waves`, `/bdk:repair-wave` |
| `bdk rules for` | `/bdk:design-architecture`, `/bdk:verify-design` (stage `design`); `/bdk:plan-draft`, `/bdk:verify-plan` (stage `plan`); `/bdk:implement-part`, `/bdk:conform-part` (stage `execute`); `/bdk:review-group`, `/bdk:comment-audit`, `/bdk:judge` (stage `review`) |
| `bdk check prepare`, `bdk check record` | `/bdk:implement-part`, `/bdk:conform-part`, `/bdk:repair-wave`, `/bdk:execute-waves` (the wave check), `/bdk:review-round`; between the two, the agent runs each printed command line itself |
| `bdk check run` | the same blocks, instead of the three steps, when your own layer sets `execution.checks: cli`: it prepares, runs the lines and records in one call |
| `bdk adr index` | `/bdk:adr`, after it writes or supersedes a record |
| `bdk adr check` | `bdk check prepare`, as the built-in lint item `bdk-adr` when `docs.adr.dir` exists; `/bdk:spec-conformance` at close |
| `bdk adr accept` | `/bdk:design`, when it publishes a design that proposes ADRs |
| `bdk adr reject` | `/bdk:design-architecture`, when a revision request drops the decision of a proposed ADR |
| `bdk adr status` | `/bdk:close`, after the pull request opens |
| `bdk adr for` | `/bdk:design-architecture`, `/bdk:verify-design`, `/bdk:plan-draft`, `/bdk:verify-plan`, `/bdk:implement-part`, `/bdk:conform-part`, `/bdk:review-group` |
| `bdk arch check` | every check run: `bdk check prepare` adds it as the lint item `bdk-arch` when the architecture doc exists ([Architecture docs](./architecture-docs.md#the-check)); `/bdk:spec-conformance` at close |
| `bdk arch render` | `/bdk:implement-part`, as the task `/bdk:plan-draft` gives the part that changes the module map; run it yourself after editing the map |
| `bdk report html` | `/bdk:show-summary` (the summary page of a design, a plan or a review) |
| `bdk tracker fetch` | `/bdk:intake` (the source issue, on the first fetch its word-for-word copy `source/issue.md`, and the run rebuilt from the `BDK design` and `BDK plan` comments), `/bdk:design`, `/bdk:plan` (after `env/comment-changed`), `/bdk:diagnose-bug` (the bug's issue), `/bdk:design` (each sub-issue after a split), `/bdk:pr-review-round` (the pull request's linked issue) |
| `bdk tracker create` | `/bdk:design` (when it publishes a Change opened from an intent), `/bdk:diagnose-bug` (a bug reported without an issue) |
| `bdk tracker sync` | `/bdk:design` (`--publish design`), `/bdk:plan` and `/bdk:debug` (`--publish plan`), `/bdk:close` (`--publish review`: the review, the summary, closing the issue) |
| `bdk tracker split` | `/bdk:design`, when it publishes a design with a split |
| `bdk tracker states` | `/bdk:intake` (the issue's title, for the Change's name) |
| `bdk git groups` | `/bdk:review-round`, `/bdk:pr-review-round`; `/bdk:review-group` and `/bdk:review-integration` for a manual round |
| `bdk git comments` | `/bdk:comment-audit` |
| `bdk git scope` | `/bdk:spec-conformance` at close |
| `bdk findings add` | `/bdk:review-group`, `/bdk:comment-audit`, `/bdk:review-integration`, `/bdk:e2e-check`, `/bdk:spec-conformance --round`, `/bdk:pr-review-round --verify` |
| `bdk findings level` | `/bdk:judge` |
| `bdk findings decide` | `/bdk:triage` |
| `bdk findings list` | `/bdk:judge`, `/bdk:triage`, `/bdk:plan-fixes`, `/bdk:auto-review`, `/bdk:review-round`, `/bdk:pr-review`, `/bdk:review-group`, `/bdk:review-integration`, `/bdk:implement-part` and `/bdk:conform-part` (fix parts) |
| `bdk findings report` | `/bdk:judge`, `/bdk:triage` |
| `bdk diagnostics report` | `/bdk:diagnose-run` |
| `bdk hooks session-start`, `bdk hooks pre-tool-use` | `hooks/hooks.json` only |

**Output, for a script that calls `bdk`.** Every command prints its result on stdout and errors on stderr, with no colour and in a stable order. With `--json` it prints exactly one JSON document on stdout, the result or `{"error": {"code", "message", "hint"}}`, and nothing on stderr. Error codes read `<class>/<name>` and keep their meaning once released. Every command exits with one of five codes: 0 success; 1 the command ran and its answer is "no" (a red check, a plan fault), with the result printed as on success; 2 a usage error (`usage/*`); 3 something the command needs is missing (`env/*`); 4 a defect in the CLI (`internal/*`). No exit code means "you may not do this now": what a "no" means for the work is the calling skill's choice. A command reads stdin only for an explicit `-` argument and never waits for input ([ADR-0010](../../adr/0010-cli-output-contract.md)). The exit codes of each command are in the [CLI reference](/bdk/reference/cli).

The same calls along the stages (a stage box stands for its orchestrator and every block it runs; dashed boxes are `bdk` commands):

```mermaid
flowchart TB
  subgraph R0[" "]
    direction LR
    S0["/bdk:setup"] --- C0["bdk config check,<br/>bdk config set"]
  end
  subgraph R1[" "]
    direction LR
    S1["/bdk:intake, /bdk:design,<br/>/bdk:plan"] --- C1["bdk tracker fetch, bdk tracker states,<br/>bdk tracker create, bdk tracker sync,<br/>bdk tracker split, bdk run status,<br/>bdk rules for, bdk plan check"]
  end
  subgraph R2[" "]
    direction LR
    S2["/bdk:execute"] --- C2["bdk run status, bdk plan check,<br/>bdk rules for, bdk check prepare,<br/>bdk check record"]
  end
  subgraph R3[" "]
    direction LR
    S3["/bdk:auto-review"] --- C3["bdk run status, bdk git groups,<br/>bdk rules for, bdk check prepare,<br/>bdk check record,<br/>bdk findings add, bdk findings level,<br/>bdk findings decide, bdk findings list,<br/>bdk findings report,<br/>bdk plan check"]
  end
  subgraph R4[" "]
    direction LR
    S4["/bdk:close"] --- C4["bdk run status,<br/>bdk tracker sync"]
  end
  R0 --> R1
  R1 --> R2
  R2 --> R3
  R3 --> R4
  classDef aside stroke-dasharray:4 3
  class C0,C1,C2,C3,C4 aside
```

## Configuration `.bdk/settings.yaml`

Three layers merge, later over earlier; arrays of items merge by `id` ([ADR-0008](../../adr/0008-configuration-layers-required.md)). `bdk config show` prints each value with the layer it came from.

```mermaid
flowchart TB
  D["defaults (the zod schema)"] --> G["global: ~/.config/bdk/settings.yaml"]
  G --> P["project: .bdk/settings.yaml (committed)"]
  P --> L["local: .bdk/settings.local.yaml<br/>(ignored)"]
  L --> SHOW["bdk config show,<br/>in the ! block of every skill"]
```

Which key steers which stage (dashed boxes hold the keys a stage reads, its blocks included):

```mermaid
flowchart TB
  subgraph R0[" "]
    direction LR
    S0["/bdk:setup"] --- C0["writes tools.test, tools.lint,<br/>tools.build, tools.e2e, languages,<br/>tracker.kind, tracker.address"]
  end
  subgraph R1[" "]
    direction LR
    S1["/bdk:intake<br/>in /bdk:design, /bdk:plan"] --- C1["models.intake<br/>tracker.kind, tracker.address,<br/>tracker.instructions"]
  end
  subgraph R2[" "]
    direction LR
    S2["/bdk:design"] --- C2["policy.questions<br/>tracker.kind, tracker.instructions<br/>policy.budgets.verifier<br/>policy.design.ux<br/>languages, rules<br/>models.explorer<br/>models.ui-designer<br/>models.designer<br/>models.verifier"]
  end
  subgraph R3[" "]
    direction LR
    S3["/bdk:plan"] --- C3["policy.budgets.verifier<br/>tracker.instructions<br/>plan.part.max-tasks<br/>plan.part.max-files<br/>plan.part.max-bytes<br/>tools.test<br/>languages, rules<br/>models.planner<br/>models.verifier"]
  end
  subgraph R4[" "]
    direction LR
    S4["/bdk:execute"] --- C4["execution.lead<br/>execution.parallel<br/>execution.max-parallel<br/>models.lead<br/>policy.budgets.part-attempts<br/>policy.escalation.model<br/>policy.escalation.effort<br/>tools.test, tools.lint, tools.build<br/>languages, rules<br/>models.implementer<br/>models.conformer<br/>policy.questions (retry)"]
  end
  subgraph R5[" "]
    direction LR
    S5["/bdk:auto-review"] --- C5["policy.gates.review<br/>policy.budgets.review-rounds<br/>execution.lead, models.lead<br/>execution.max-parallel<br/>tools.e2e, tools.test,<br/>tools.lint, tools.build<br/>languages, rules<br/>models.reviewer, models.judge,<br/>models.integration-reviewer,<br/>models.e2e-tester,<br/>models.verifier<br/>fix pass:<br/>plan.part.max-tasks<br/>plan.part.max-files<br/>plan.part.max-bytes<br/>policy.budgets.part-attempts<br/>policy.escalation.model<br/>policy.escalation.effort<br/>models.implementer<br/>models.conformer"]
  end
  subgraph R6[" "]
    direction LR
    S6["/bdk:close"] --- C6["models.verifier, tracker.kind;<br/>base and branch<br/>come from git"]
  end
  R0 --> R1
  R1 --> R2
  R2 --> R3
  R3 --> R4
  R4 --> R5
  R5 --> R6
  classDef aside stroke-dasharray:4 3
  class C0,C1,C2,C3,C4,C5,C6 aside
```


The same as a list, key by key; types, defaults and allowed values are in the [settings reference](/bdk/reference/settings).

| Key | Read by |
|---|---|
| `tools.test`, `tools.lint`, `tools.build` | `bdk check prepare` (in `/bdk:implement-part`, `/bdk:conform-part`, `/bdk:repair-wave`, `/bdk:execute-waves`, `/bdk:review-round`, each at its check point); `/bdk:setup` writes them |
| `tools.e2e` | `/bdk:e2e-check`, `/bdk:diagnose-bug`; `/bdk:setup` writes it |
| `languages`, `rules` | `bdk rules for` (in the design, plan, execute and review blocks above) |
| `policy.gates.review` | `/bdk:triage` |
| `policy.design.ux` | `/bdk:design` (whether `/bdk:explore-ui` and `/bdk:design-ui` run), `/bdk:explore-ui` |
| `policy.questions` | `/bdk:design` (an AC changed outside BDK), `/bdk:design-ui`, `/bdk:design-architecture`, `/bdk:execute` (retry), `/bdk:pr-review` (post); `/bdk:intake` and `/bdk:plan` ask nothing |
| `policy.budgets.verifier` | `/bdk:design`, `/bdk:plan` |
| `policy.budgets.part-attempts` | `/bdk:execute-waves` |
| `policy.budgets.review-rounds` | `/bdk:auto-review`, `/bdk:triage` |
| `policy.escalation.model`, `policy.escalation.effort` | `/bdk:execute-waves` |
| `plan.part.max-tasks`, `plan.part.max-files`, `plan.part.max-bytes` | `bdk plan check`, `/bdk:plan-draft`, `/bdk:plan-fixes`, `/bdk:diagnose-bug` |
| `execution.lead` | `/bdk:execute`, `/bdk:auto-review`, `/bdk:pr-review` |
| `execution.max-parallel` | `/bdk:review-round`, `/bdk:pr-review`, `/bdk:pr-review-round`, `/bdk:execute-waves` |
| `execution.parallel` | `/bdk:execute-waves` |
| `execution.checks` | `bdk check run`, and the agents of `/bdk:implement-part`, `/bdk:conform-part`, `/bdk:repair-wave`, `/bdk:execute-waves` and `/bdk:review-round` through `check-protocol`; only the global and local layers may set it |
| `models.<role>.model`, `models.<role>.effort` for the roles `lead`, `intake`, `explorer`, `ui-designer`, `designer`, `planner`, `verifier`, `implementer`, `conformer`, `reviewer`, `integration-reviewer`, `comment-auditor`, `e2e-tester`, `judge`, `analyst` | the `Agent` call that starts that role (`model` and `effort`) |
| `tracker.kind`, `tracker.address`, `tracker.instructions` | `bdk tracker` (in `/bdk:intake`, `/bdk:design`, `/bdk:plan`, `/bdk:debug`, `/bdk:close`, `/bdk:pr-review-round`); a stage follows `tracker.instructions` when `tracker.kind` is not `github`; `/bdk:setup` writes them |
| `docs.adr.dir`, `docs.adr.index`, `docs.adr.layout` | `bdk adr` (every verb), `bdk check prepare` (the item `bdk-adr`); the skills that read or write ADRs (`/bdk:adr`, `/bdk:explore`, the design blocks, `/bdk:spec-conformance`); `/bdk:setup` writes them |
| `docs.architecture` | `bdk arch`, `bdk check prepare` (the item `bdk-arch`); the design and plan blocks, `/bdk:implement-part`, `/bdk:spec-conformance`; `/bdk:setup` writes it |
| `docs.glossary` | `/bdk:glossary`, the design and plan blocks, `/bdk:implement-part`, `/bdk:spec-conformance`; `/bdk:setup` writes it |
| `steps` | no orchestrator yet; the configuration accepts it |
| `hooks.subagent-git` | `bdk hooks pre-tool-use` |

## Hooks

Both hooks run the bundled CLI, `node "${CLAUDE_PLUGIN_ROOT}/dist/bdk.mjs" hooks <event> -`, with the host's payload on stdin and a 10 second timeout. The [hooks reference](/bdk/reference/hooks) lists their input and output.

```mermaid
sequenceDiagram
  participant H as host
  participant B as bdk hooks
  participant C as configuration
  Note over H,C: SessionStart, every session
  H->>B: bdk hooks session-start
  B->>C: load from the session cwd
  alt not configured<br/>or invalid
    B-->>H: one warning, no context
  else configured
    B-->>H: five lines: the project root,<br/>stages, other entry points,<br/>resume, direct small edits
  end
  Note over H,C: PreToolUse, every Bash call
  H->>B: bdk hooks pre-tool-use
  B-->>H: allow or deny
```

In a configured project the session start context tells the main session how work is done there, before any skill runs: work with behaviour to specify goes through the stages `/bdk:design`, `/bdk:plan`, `/bdk:execute`, `/bdk:auto-review` and `/bdk:close`, each started by the user after the one before names it, an issue with acceptance criteria starting at `/bdk:plan #<n>` and a vague issue or an intent at `/bdk:design`; `/bdk:debug` fixes a bug that needs diagnosis and `/bdk:pr-review` reviews a pull request; a stage that stopped continues when its command runs again; a small edit you can see whole is done directly. Its first line names the project root; the four lines after it are the same in every project, and the text reads neither the settings nor the run state. How to use the `bdk` CLI itself is not in it.

The `PreToolUse` guard denies only when all four hold, checked cheapest first so most calls never touch the file system:

```mermaid
flowchart TB
  A{{"Bash call of a subagent<br/>other than bdk:lead?"}} -->|"no: main thread or lead"| OK["allow"]
  A -->|"yes"| B{{"changes git history?<br/>commit, merge, rebase, reset,<br/>push, pull, cherry-pick, ..."}}
  B -->|"no"| OK
  B -->|"yes"| C{{"configuration ok and<br/>hooks.subagent-git: true?"}}
  C -->|"no (the default)"| OK
  C -->|"yes"| DENY["deny: leave the changes in the tree,<br/>the lead or the main thread commits"]
```

**When a hook breaks.** Both hook commands speak the host's hook protocol, not the CLI's exit codes: they print the host's JSON and exit 0 for every decision, a denial included. A failure of the command itself (a missing bundle, a Node that is missing or too old, a defect) never blocks your work: the guard's line in `hooks.json` ends in `|| exit 1`, which the host reports and ignores, so the Bash call goes ahead; the session start's line ends in `|| exit 2`, which shows the error to you as one line. In a project that is not configured, or whose configuration is invalid, the guard allows and the session start warns.

Without the guard, the rule still holds by instruction: the `implementer`, `conformer` and other worker agents are told never to run `git commit`, `add`, `stash`, `reset`, `merge` and the like, and `/bdk:execute-waves` stops when a commit it did not make shows in `git log`.

## Sources

- `plugins/bdk/src/main.ts`, `plugins/bdk/src/slices.ts`, `plugins/bdk/src/*/commands/`
- `plugins/bdk/src/config/domain/settings.ts` (the settings schema)
- `plugins/bdk/hooks/hooks.json`, `plugins/bdk/src/hooks/`
- `plugins/bdk/skills/*/SKILL.md` (the commands and keys each skill uses)
