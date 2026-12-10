# The BDK workflow - from an intent to a pull request

How the BDK v3 stages chain into one workflow, where the user decides, and how the user moves a Change from one stage to the next.

Notation in the diagrams: see the [glossary](./glossary.md#notation-in-the-diagrams).

## From intent to pull request

Each stage is a command of its own, and each one ends its turn with a report that names the next command. A Change starts at one of two entry points, picked by how well its issue is described ([ADR-0040](../../adr/0040-one-intake-two-entry-points.md)): `/bdk:plan #<n>` for an issue that states its acceptance criteria, `/bdk:design #<n>` or `/bdk:design "<intent>"` for a vague issue or an idea. Both first run `/bdk:intake`, a cheap block that opens the Change: it copies the issue word for word into `R/source/issue.md` and its acceptance criteria word for word into the `## Proposal` of `R/issue.md`. A stage writes its result to files and starts at its first missing file, so any stage can be run again after a break.

A stage checks only that its input is there, never which path made it: design needs a `## Proposal` (intake writes it), plan needs acceptance criteria and a finished design when one was started, execute needs a passed plan and, after a design, an approved gate ([ADR-0031](../../adr/0031-stages-check-input-contracts-and-stale-by-input-hash.md)). So you may run the stages and their blocks in an order of your own, and edit `issue.md` or a plan part with any tool, such as a grilling session: each verifier report and gate records a hash of the input it judged, and once that input changes the file is [stale](./run-state.md#input-hashes-and-stale-files). The next `/bdk:design` or `/bdk:plan` runs the verifier again on the edit, and `bdk run status` reads the same files.

```mermaid
flowchart TB
  SETUP["/bdk:setup<br/>once per project"] --> IN(["an issue or an intent"])
  IN -->|"vague issue or intent"| DES["/bdk:design<br/>intake, then R/issue.md: AC grilled,<br/>scenarios, key decisions, proposed ADRs"]
  IN -->|"issue with AC:<br/>intake, no design"| PLAN
  DES --> DG(["design gate<br/>policy.gates.design"])
  DG -.->|"request changes"| DES
  DG -->|"approve: the issue created<br/>or synced to the tracker"| PLAN["/bdk:plan<br/>R/plan/parts/NN.md"]
  PLAN --> EXE["/bdk:execute<br/>code, a commit per part"]
  EXE --> AR["/bdk:auto-review<br/>rounds and fix passes"]
  AR --> TG(["/bdk:triage per round<br/>policy.gates.review"])
  TG -.->|"fix decisions:<br/>fix pass, next round"| AR
  TG -->|"no fix left"| CLOSE["/bdk:close<br/>push, PR, ADR statuses,<br/>close the issue"]
  CLOSE --> PR(["pull request<br/>the user reviews and merges"])
```

The spec of a Change is its issue ([tracker specs](./tracker-specs.md)): intake, design and plan work on its local copy and the run files under the git-ignored `.bdk/runs/<change>/`, and write to the tracker only at the design gate and at close, so nothing of the spec is committed. What the Change does to the project's ADRs, glossary and module map is proposed at design, accepted at the gate and checked again at close ([living documentation](./living-docs.md)). At the design gate a change too large for one pull request can be split into sub-issues, each its own Change with its own pull request. Three more entry points reuse these stages:

A Change whose issue states its acceptance criteria can skip the design ([ADR-0038](../../adr/0038-design-or-straight-to-the-plan.md), [ADR-0040](../../adr/0040-one-intake-two-entry-points.md)): you start it with `/bdk:plan #<n>`, the plan parts own its acceptance criteria in place of scenarios and follow its `### Binding for the plan`, `/bdk:verify-plan` checks each criterion against the source word for word, and no gate stands before execute. A Change started from an intent has no issue until its design gate creates one. `bdk run status` sends a Change with no scenarios, key decisions, design report or gate straight to the plan when its issue holds an acceptance criterion, and to the design when it holds none ([run state](./run-state.md#how-bdk-run-status-derives-the-stage)).

```mermaid
flowchart TB
  subgraph B["/bdk:debug"]
    direction LR
    B1["/bdk:diagnose-bug:<br/>one-part fix Change"] --> B2(["fix gate"])
    B2 --> B3["execute,<br/>auto-review"]
  end
  subgraph C["/bdk:pr-review"]
    direction LR
    C1["review lead<br/>on any open PR"] --> C2(["post the review?"])
    C2 --> C3["one GitHub review"]
  end
  B ~~~ C
```

Points where the user decides, and the setting that skips them:

| Point | Skill | Asked when | Skipped when |
|---|---|---|---|
| Missing or vague acceptance criteria | `/bdk:design-architecture`, its first frontier | the issue or intent states no AC, or one with no result a test can compare | never: under `decide-and-record` it stays open as a scope-log entry `By: needs-user`, and the design stops naming it |
| A change of an acceptance criterion | `/bdk:design-architecture` | an AC would be dropped, narrowed or reinterpreted | never: under `decide-and-record` it stays open as a scope-log entry `By: needs-user`, and the stage stops naming it |
| Open design decisions, data-model changes | `/bdk:design-architecture` | a decision the proposal, code or conventions do not settle | `policy.questions: decide-and-record` (recorded as `Decided without the user:`) |
| Design gate | `/bdk:design` | after a passing `verify-N.md`; with the intent page when the scope changed since intake | `policy.gates.design: auto`, unless the scope changed since the last approved gate |
| Retry blocked parts | `/bdk:execute` | the lead returns `Status: blocked` | never retried under `decide-and-record`: the stage stops |
| Triage of findings | `/bdk:triage` | every round with undecided findings | `policy.gates.review: auto` (fixed policy table) |
| Fix gate | `/bdk:debug` | after a `ready` diagnosis | `policy.gates.design: auto` |
| Post the PR review | `/bdk:pr-review` | before anything reaches GitHub | `policy.questions: decide-and-record`, or "post without asking" in the request |

## Moving a Change on

You start every stage ([ADR-0036](../../adr/0036-stages-are-started-by-the-user.md)). A stage ends with a short report that names the next command; running that command is your approval of what the stage produced. Loops inside a stage (the design and plan verifiers, the review rounds) run on their own, bounded by `policy.budgets.*`; how much a stage decides alone is set by `policy.questions` and `policy.gates.*`.

```mermaid
flowchart TB
  U(["you"]) --> CMD["/bdk:&lt;stage&gt; &lt;change&gt;"]
  CMD --> STAGE["the stage runs<br/>from its first<br/>missing file"]
  STAGE --> REP["report:<br/>what it wrote,<br/>the next command"]
  REP --> U
  U -. "where does it stand?" .-> ST["bdk run status &lt;change&gt;<br/>stage, stale files, parts"]
```

- Each Change has its own run directory `.bdk/runs/<change>/` and its own branch from the base (no stacking, [ADR-0007](../../adr/0007-no-stacked-pull-requests.md)), so several Changes, in one checkout or in worktrees that share `.bdk/runs/`, never block each other.
- `bdk run status <change>` derives where a Change stands from its files alone ([run state](./run-state.md#how-bdk-run-status-derives-the-stage)); without an argument it takes the only Change under `.bdk/runs/`.
- A Change is done when `bdk run status` says `done`: `R/close/pr.md` exists ("PR opened"), or the design gate split it ("split into sub-issues"); then each sub-issue is a Change of its own, `<change>-<key>`, started in the order of its blockers (a `full` sub-issue at `/bdk:design`, one with `design: none` at `/bdk:plan`).
- Once a design has started (scenarios, key decisions, a design report or a gate), the stage stays `design` while `R/design/gate.md` is not approved: `bdk run status` never moves past it without that gate. A Change without a design has no gate and starts at the plan.
- A stale file sends the Change back to the stage that wrote it: an `issue.md` edited after the gate puts it back to design verification, a plan part edited after its report back to plan verification. When the design or the plan changed after execute committed a part, `bdk run status` names the step `stale-after-execute`: revert the branch, or start a new Change; BDK does not plan again on top of built parts.
- Before `/bdk:execute`, commit what the design left in the tree (an ADR, a doc), for example with `/bdk:commit`: the execute lead builds only on a clean tree and stops naming the files otherwise.
- A Change whose scope log holds an open entry `By: needs-user` (no later entry `Answers: SL-n`) waits for you: `/bdk:design <change>` in a session that can ask answers it.

## Sources

- `plugins/bdk/skills/*/SKILL.md`, in particular `intake`, `design`, `plan`, `execute`, `auto-review`, `close`, `debug`, `pr-review`
- `plugins/bdk/src/run/domain/status.ts` (`bdk run status`)
