# Glossary - the words BDK uses, in one place

| Term | Meaning |
|---|---|
| **Change** | One piece of work: one issue in the tracker, which holds its spec and plan as BDK comments ([tracker specs](./tracker-specs.md)), with its run directory `.bdk/runs/<change>/`, its own branch and one pull request. |
| **Spec** | `issue.md`, the spec of a Change in its run directory: `## Proposal` (intent, acceptance `AC-n`, binding for the plan, copied from the issue), `## Acceptance scenarios` and `## Key decisions`. It is published on the issue as the `BDK design` comment; the issue's body stays as its author wrote it. _Avoid_: issue body. |
| **Publication** | A stage putting its verified result on the issue with `bdk tracker sync --publish`: the design as the `BDK design` comment, the plan (`checklist.md` and the parts) as the `BDK plan` comment, each edited in place; the close adds the review as the `BDK review` comment. With `tracker.publish: artifacts` each is an issue artifact instead, and a "BDK comment" in these pages means that artifact ([ADR-0045](../../adr/0045-bdk-documents-as-issue-artifacts.md)). Starting the next stage approves it; when the run files and a comment differ, `bdk tracker fetch` rebuilds the run from the comment ([ADR-0041](../../adr/0041-design-and-plan-as-tracker-comments.md)). |
| **Publication record** | `design/published.md` or `plan/published.md`: the comment a publication wrote, the last scope-log entry and the input published. A current record stands for its stage in `bdk run status` ([run state](./run-state.md#publication-records)). |
| **Scenario** | A WHEN / THEN example under `## Acceptance scenarios`, named by its `###` heading, that can run against the product; the acceptance criterion of the whole run. |
| **Sub-issue** | A piece of a Change too large for one pull request, split in its design and created when the design is published; it runs as its own Change, `<change>-<key>`, from the plan, or from a design of its own bound by the parent's key decisions. |
| **Stage** | One of intake, design, plan, execute, review, close: one command each. Intake runs inside `/bdk:design` or `/bdk:plan`, whichever you start a Change with. |
| **Intake** | The cheap block that opens a Change from an issue or an intent (`/bdk:intake` on `bdk:intake`): it keeps the issue word for word in `source/issue.md` and copies its acceptance criteria and implementation notes verbatim into `## Proposal`, rewriting nothing ([`/bdk:intake`](./orchestrators.md#bdk-intake)). |
| **Explore index** | `explore/index.md` of a Change: one line per explore file with the dimensions it covers (`modules`, `callers`, `tests`, `prior-art`, `building-blocks`, `constraints`, and `acceptance`, `product`, `ui`), so a stage tells whether the exploration is enough before it asks an explorer for more ([run state](./run-state.md)). |
| **Prior art** | A feature of your repository that already does what a Change does for something else; the design builds on it or says why not. A **building block** is a function, module, helper or declared dependency the Change can reuse. |
| **Orchestrator** | The command that runs a stage, such as `/bdk:design`; it composes blocks and publishes their result, and does no block's work. |
| **Block** | One job inside a stage, such as `/bdk:verify-design`; every block is also a skill you can run alone. |
| **Agent** | A subagent a block runs on, such as `bdk:verifier`, with its own model and tools ([agents](./agents.md)). |
| **Lead** | The `bdk:lead` agent that runs a long stage (execute, a review round) in the background by default (`execution.lead`) and commits each part and wave it builds. |
| **Author and checker** | A block that writes (a design, code) and a separate block that checks it on a fresh context; the author never checks its own work ([what each stage checks](./stages.md)). |
| **Plan part** | A slice of the work one agent builds alone: its files, the scenarios it makes true, its tasks (`plan/parts/NN.md`); [how a plan is cut](./stages.md#how-a-plan-is-cut). |
| **Wave** | Parts with no dependency between them. The execute lead builds them at the same time in your checkout, each by its own implementer, then runs the wave check on everything they changed; the next wave starts when it passes. Waves follow from each part's `depends-on`. |
| **Gate** | A point where a stage waits for your decision: the review gate, where `/bdk:triage` asks what to do with each finding (`policy.gates.review`). A design or a plan has none: starting the next stage approves it ([gates and budgets](./gates-and-budgets.md)). |
| **Stale** | A verifier report or publication record whose input changed after it was written: the `input` hashes in its frontmatter no longer match `issue.md` or the plan parts, by any tool's edit. A stale file counts as missing, and so does every file after it, until its stage runs again ([run state](./run-state.md#input-hashes-and-stale-files)). |
| **Budget** | The most passes or retries a loop may take, so a run always ends. |
| **Grilling** | The conversation of the design stage in which the designer asks, round by round, every decision whose prerequisites are settled (the frontier), each with its recommended answer, until nothing is left silently assumed; recorded in `design/grilling.md` ([`/bdk:design`](./orchestrators.md#bdk-design)). _Avoid_: question round, interview. |
| **Review round** | One pass of reviewers, checks, the E2E tester and the judge over the Change, or over the fixes of the round before. |
| **Finding** | One problem a round found, with its evidence; judged to a level, then decided: fix, accept or defer ([findings](./findings.md)). |
| **Triage** | Deciding what happens to each finding, by you or by policy. |
| **Rule** | A short coding choice or fact the implementers follow and the reviewers check ([rules](./rules.md)). |
| **Run state** | The files under `.bdk/runs/` every stage writes, so the work can resume and be traced ([run state](./run-state.md)). |
| **Living documentation** | The ADRs, the glossary and the C4 architecture docs of your project: how it works today, kept current by the stages and checked by `bdk adr check` and `bdk arch check` ([living documentation](./living-docs.md)). |
| **ADR** | A record of a decision in force that is hard to reverse, surprising without context and the result of a real trade-off; its `status` follows the issues that implement it. |
| **Module map** | Level 3 of the C4 docs: each module with its responsibility, its path and the modules it uses, the data the diagrams are drawn from ([architecture docs](./architecture-docs.md)). |

## Notation in the diagrams

`/bdk:<name>` is a skill (a command, a lead skill or a block), `bdk:<agent>` a subagent from the plugin's agents, `bdk <group> <verb>` a command of the `bdk` command line. `R` is the run directory of a Change, `.bdk/runs/<change>/`. Hexagons are decisions taken from files or settings; rounded nodes are points where you decide.
