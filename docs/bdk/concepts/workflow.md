# The BDK workflow - from an intent to a pull request

How the BDK v3 stages chain into one workflow, where the user decides, and how the autopilot `/bdk:run` drives a queue of Changes.

Notation in the diagrams: see the [glossary](./glossary.md#notation-in-the-diagrams).

## From intent to pull request

Each stage is a command of its own, and each one ends its turn with a report that names the next command. A stage writes its result to files and starts at its first missing file, so any stage can be run again after a break.

A stage checks only that its input is there, never which path made it: design needs a `## Proposal`, plan needs the scenarios and key decisions, execute needs a passed plan and an approved gate ([ADR-0031](../../adr/0031-stages-check-input-contracts-and-stale-by-input-hash.md)). So you may run the stages and their blocks in an order of your own, and edit `issue.md` or a plan part with any tool, such as a grilling session: each verifier report and gate records a hash of the input it judged, and once that input changes the file is [stale](./run-state.md#input-hashes-and-stale-files). The next `/bdk:design` or `/bdk:plan` runs the verifier again on the edit, and `/bdk:run` picks up from the same files.

```mermaid
flowchart TB
  SETUP["/bdk:setup<br/>once per project"] --> PROP["/bdk:propose<br/>R/issue.md: Proposal"]
  PROP --> DES["/bdk:design<br/>R/issue.md: scenarios,<br/>key decisions, proposed ADRs"]
  DES --> DG(["design gate<br/>policy.gates.design"])
  DG -.->|"request changes"| DES
  DG -->|"approve: the issue<br/>synced to the tracker"| PLAN["/bdk:plan<br/>R/plan/parts/NN.md"]
  PLAN --> EXE["/bdk:execute<br/>code, a commit per part"]
  EXE --> AR["/bdk:auto-review<br/>rounds and fix passes"]
  AR --> TG(["/bdk:triage per round<br/>policy.gates.review"])
  TG -.->|"fix decisions:<br/>fix pass, next round"| AR
  TG -->|"no fix left"| CLOSE["/bdk:close<br/>push, PR, ADR statuses,<br/>close the issue"]
  CLOSE --> PR(["pull request<br/>the user reviews and merges"])
```

The spec of a Change is its issue ([tracker specs](./tracker-specs.md)): propose, design and plan work on its local copy and the run files under the git-ignored `.bdk/runs/<change>/`, and write to the tracker only at the design gate and at close, so nothing of the spec is committed. What the Change does to the project's ADRs, glossary and module map is proposed at design, accepted at the gate and checked again at close ([living documentation](./living-docs.md)). At the design gate a change too large for one pull request can be split into sub-issues, each its own Change with its own pull request. Three more entry points reuse these stages:

A Change that leaves nothing open takes a shorter path, the **light design** ([ADR-0032](../../adr/0032-light-design-and-sub-issue-designs.md)): propose proposes it, `/bdk:design` writes only the scenarios, `/bdk:plan` plans and verifies scenarios and plan, and the design gate comes after the plan, approving both. `bdk run status` follows that order from `design/light.md` ([run state](./run-state.md#how-bdk-run-status-derives-the-stage)).

```mermaid
flowchart TB
  subgraph A["/bdk:run"]
    direction LR
    A1["queue from an intent<br/>or issues"] --> A2["per Change: branch,<br/>propose ... close"]
    A2 --> A3["PR per Change"]
  end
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
  A ~~~ B ~~~ C
```

Points where the user decides, and the setting that skips them:

| Point | Skill | Asked when | Skipped when |
|---|---|---|---|
| Open questions of the intent | `/bdk:propose` | two readings change the scope, or a conditional AC does not hold | `policy.questions: decide-and-record` (recorded under `### Decided without the user`), except a question that changes an AC |
| A change of an acceptance criterion | `/bdk:propose`, `/bdk:design-architecture` | an AC would be dropped, narrowed or reinterpreted | never: under `decide-and-record` it stays open as a scope-log entry `By: needs-user`, and `/bdk:run` goes on with the next Change |
| Open design decisions, data-model changes | `/bdk:design-architecture` | a decision the proposal, code or conventions do not settle | `policy.questions: decide-and-record` (recorded as `Decided without the user:`) |
| Design gate | `/bdk:design` | after a passing `verify-N.md`; with the intent page when the scope changed since propose | `policy.gates.design: auto`, unless the scope changed since the last approved gate |
| Retry blocked parts | `/bdk:execute` | the lead returns `Status: blocked` | never retried under `decide-and-record`: the stage stops |
| Triage of findings | `/bdk:triage` | every round with undecided findings | `policy.gates.review: auto` (fixed policy table) |
| Fix gate | `/bdk:debug` | after a `ready` diagnosis | `policy.gates.design: auto` |
| Post the PR review | `/bdk:pr-review` | before anything reaches GitHub | `policy.questions: decide-and-record`, or "post without asking" in the request |

## Autopilot: `/bdk:run` over a queue

`/bdk:run` writes only the run file of its checkout: `.bdk/runs/run.json`, or `.bdk/runs/run.<worktree>.json` in a linked worktree, so worktrees that share `.bdk/runs/` each run their own queue ([run state](./run-state.md#one-queue-per-checkout)). It calls the same stage skills a user would, one Change at a time, each Change on its own branch from the base (no stacking, [ADR-0007](../../adr/0007-no-stacked-pull-requests.md)). It stops whenever a stage ends without moving its Change on, and it never answers a question or passes a gate for you: how much a stage decides alone is set by `policy.questions` and `policy.gates.*` ([ADR-0018](../../adr/0018-autopilot-adds-no-autonomy.md)).

```mermaid
flowchart TB
  A["/bdk:run<br/>[--until stage]<br/>[intent | #issue ...]"] --> ARGS{{"arguments?"}}
  ARGS -->|"none"| RJ{{"run file<br/>of this checkout?"}}
  RJ -->|"no"| ASK["stop: ask what to run,<br/>write nothing"]
  RJ -->|"yes"| NEXT
  ARGS -->|"given"| UNF{{"a queue<br/>unfinished?"}}
  UNF -->|"yes"| STOP1["stop: show the queue"]
  UNF -->|"no"| BUILD["build the queue<br/>bdk tracker,<br/>blocked-by<br/>write the run file"]
  BUILD --> NEXT
  NEXT{{"next Change<br/>not done?"}}
  NEXT -->|"none left"| FINAL["final report:<br/>PRs, decisions,<br/>needs-user<br/>Changes"]
  NEXT -->|"its branch<br/>exists"| CLEAN
  NEXT -->|"no branch"| BLK{{"queue blockers<br/>merged?"}}
  BLK -->|"no"| WAIT["the Change waits"] --> NEXT
  BLK -->|"yes"| CLEAN{{"on its branch,<br/>or a clean tree?"}}
  CLEAN -->|"no"| STOP3["stop: name the<br/>uncommitted files"]
  CLEAN -->|"yes"| SW["git switch, or a new<br/>branch from origin/base"]
  SW --> ST
  ST["bdk run status --json<br/>stage of this Change"]
  ST -->|"done, split,<br/>needs-user<br/>or stop point"| NEXT
  ST -->|"a stage"| CALL["Skill /bdk:&lt;stage&gt;"]
  CALL --> MOVED{{"stage<br/>moved on?"}}
  MOVED -->|"yes"| ST
  MOVED -->|"no"| STOP2["stop the run:<br/>the stage waits<br/>for the user"]
```

- Each Change's name is fixed when the queue is built (`<n>-<slug>` for an issue, or the name of its run directory `.bdk/runs/<n>-*/`) and passed to `/bdk:propose` with `--name`, so a resumed run finds the same branch and files.
- A Change is done when `bdk run status` says `done`: `R/close/pr.md` exists ("PR opened"), or the design gate split it ("split into sub-issues"); then `/bdk:run` queues one Change per sub-issue, `<change>-<key>`, right after it, in the order of their blockers (a `full` sub-issue starts at design, a `light` one at the plan), and the split Change counts as merged when every sub-issue Change is. A blocker counts as merged only when `gh pr view` of its pull request says `MERGED`; a blocker outside the queue never makes a Change wait.
- `/bdk:run` never carries one Change's files onto another branch: before it switches, uncommitted files stop the run, naming them and the branch they are on.
- The stage stays `design` while `R/design/gate.md` is not approved: `bdk run status` never moves past it without that gate.
- A stale file sends the Change back to the stage that wrote it: an `issue.md` edited after the gate puts it back to design verification, a plan part edited after its report back to plan verification. When the design or the plan changed after execute committed a part, `bdk run status` names the step `stale-after-execute` and `/bdk:run` stops with the two ways on: revert the branch, or start a new Change; BDK does not plan again on top of built parts.
- Before `execute`, `/bdk:run` commits what the design left in the tree (an ADR, a doc) with `/bdk:commit`: the execute lead builds only on a clean tree.
- A Change whose scope log holds an open entry `By: needs-user` (no later entry `Answers: SL-n`) is marked `"needs-user": "SL-n"` in the run file; what its design left in the tree is committed on its branch and the run goes on with the next Change. The final report names the entry; `/bdk:design <change>` in a session that can ask answers it, and the next `/bdk:run` continues the Change.
- `/bdk:run --until <stage>` (`propose`, `design`, `plan`, `execute` or `auto-review`) stops each Change after that stage: a design or a plan alone is one command. The call writes the stop point into the run file as `"until"`, so a resume after a compaction keeps it; a Change past it gets no further stage call, what its design left in the tree is committed, and the queue goes on with the next Change. Gates and questions before the stop point reach you as `policy.*` says. A later `/bdk:run` without `--until` removes the key and continues each Change at its next stage, read from its files like any other.
- A stage stops the run when it waits for the user: a gate or a question, a blocked part, a spent budget, a failing `/bdk:spec-conformance` report, a failed push.

## Sources

- `plugins/bdk/skills/*/SKILL.md`, in particular `run`, `propose`, `design`, `plan`, `execute`, `auto-review`, `close`, `debug`, `pr-review`
- `plugins/bdk/src/run/domain/status.ts` (`bdk run status`)
