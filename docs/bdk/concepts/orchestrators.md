# Orchestrators - what each BDK command runs, in which order

Each orchestrator composes blocks and agents; the diagrams show the order, the parallel work, the loops, the budgets, the retries and the model escalation.

Notation in the diagrams: see the [glossary](./glossary.md#notation-in-the-diagrams).

Every orchestrator runs in the main thread, starts with a `!` block that runs `bdk config show`, and stops with "BDK not configured: run /bdk:setup" when there is no configuration. Each one writes only its own result file, and `bdk tracker sync` the publication record of a stage that publishes; the blocks write everything else.

## `/bdk:setup`

```mermaid
flowchart TB
  S1["read the state: bdk config show"] --> SX["/bdk:explore-project<br/>Agent bdk:explorer, sonnet"]
  SX -->|".bdk/runs/setup/project-map.md"| S2["detect the stack, wrappers, the E2E entry,<br/>doc paths and the tracker<br/>from the map, files and git remote"]
  S2 --> S3(["ask only open questions<br/>AskUserQuestion, at most 4"])
  S3 --> S4["write .bdk/settings.yaml"]
  S4 --> S5["bdk config check until exit 0"]
  S5 --> S6["permission allow rules<br/>.claude/settings.json"]
  S6 --> S8["gitignore .bdk/runs/, settings.local.yaml<br/>and what /.bdk/ hid"]
  S8 --> S9["Playwright for a browser item,<br/>when you agreed in the questions"]
  S9 --> S10["bdk config show, npx -y lavish-axi --version,<br/>report: sources, left-out tools,<br/>decision surface"]
```

Setup runs on `opus` (its `model` frontmatter), whatever the session model; the map comes from `bdk:explorer`, which `models.explorer` sets. A re-run keeps every value a layer sets and fills only what is missing; an argument such as "add the e2e entry" limits the run to that change.

In a repository of several packages, setup detects the check items per package and writes `paths` on an item whose command covers only part of the repository (`api/**` for a package in its own directory, `**/*.py` for packages that share the root), so `bdk check prepare` runs it only for the files it owns; an item that covers the whole repository gets no `paths`. Setup never installs or deletes anything without your answer: deleting v2 files and installing Playwright are questions of their own, and when it cannot ask, it keeps the files, installs nothing and lists both in the report. It never runs a project command to try a value, and never commits.

## `/bdk:intake`

The block that opens a Change ([ADR-0040](../../adr/0040-one-intake-two-entry-points.md)). `/bdk:plan #<n>` and `/bdk:design #<n> | "<intent>"` run it first; you can also run it alone to open a Change without planning or designing it. Its step 0 hands the work to one `bdk:intake` agent (`haiku`, `models.intake`) and waits for it.

```mermaid
flowchart TB
  I0["/bdk:intake<br/>step 0"] --> I1["Agent bdk:intake, haiku<br/>foreground, models.intake"]
  I1 --> I2{{"configured?"}}
  I2 --> I3["name the Change<br/>by the project's naming rule,<br/>else &lt;number&gt;-&lt;slug&gt;"]
  I3 -->|"an intent, issue.md<br/>holds ## Proposal"| I7
  I3 -->|"an issue"| I4["bdk tracker fetch:<br/>R/issue.json, R/source/issue.md<br/>on the first fetch; R/issue.md,<br/>checklist.md, plan parts rebuilt<br/>from the BDK comments"]
  I3 -->|"an intent"| I4B["write R/source/issue.md:<br/># Intent and the words"]
  I4 -->|"issue.md holds<br/>## Proposal"| I7
  I4 --> I5["write R/issue.md: ## Proposal<br/>Intent quoted, Acceptance AC-n verbatim<br/>or None., Binding for the plan verbatim<br/>or None.; open R/scope-log.md"]
  I4B --> I5
  I5 --> I6["bdk tracker check,<br/>each AC compared<br/>with the source"]
  I6 --> I7["reply: Change, Issue, AC,<br/>Binding, comments touching AC"]
```

It copies and never rewrites: an AC is an item of the issue's acceptance criteria section (`Acceptance criteria`, `Acceptance signal`, `Definition of done`, ...) or checklist, word for word, its condition kept; an item is never merged, split, narrowed or inferred from prose. The rest of the issue (scope, context, out of scope, open questions) stays in `R/source/issue.md`, where the design and the verifiers read it. It asks nothing, writes nothing to the tracker, never commits or branches, and names no next stage: you picked it. A comment that adds, changes or drops an AC is named in its reply, not applied. A Change already open (its `issue.md` holds `## Proposal`) is left as it is, except that from an issue the fetch always runs: when the issue holds a `BDK design` or `BDK plan` comment that the run files lack or differ from, the tracker wins, the run is rebuilt from the comments with its [publication records](./run-state.md#publication-records), and each replaced file is kept under `R/replaced/` ([ADR-0041](../../adr/0041-design-and-plan-as-tracker-comments.md)).

## `/bdk:design`

`/bdk:design #<n>` or `/bdk:design "<intent>"` first runs `/bdk:intake` and takes the Change its reply names; `/bdk:design <change>` continues an open Change. Then up to four blocks and a publication. The map comes from explorers started in one message: `/bdk:explore` maps the code, `/bdk:explore-prior-art` finds what the repository already has that the Change can build on (similar features and reusable building blocks, `R/explore/design-prior-art.md`), when `### Acceptance` holds an AC `/bdk:recon` checks each conditional one in the code (`R/explore/design-recon.md`, nothing when none is conditional), when `tools.e2e` has an item `/bdk:explore-product` records how the product behaves today where the Change changes it (it writes nothing for a Change that only adds), and when the Change may touch the UI `/bdk:explore-ui` maps its screens; the map then takes as long as the slowest explorer, and `R/explore/index.md` lists every file of `R/explore/` with the dimensions it covers (`modules`, `callers`, `tests`, `prior-art`, `building-blocks`, `constraints`, and `acceptance`, `product`, `ui`), so a later stage tells from the index alone whether the exploration is enough. With prior art, the designer chooses the base in a key decision, and `/bdk:verify-design` fails a design that builds a second solution beside it without a reason. A Change that touches the UI then gets `/bdk:design-ui` before `/bdk:design-architecture`: what the user sees is settled first and the architecture serves it ([ADR-0034](../../adr/0034-design-the-user-experience-before-the-architecture.md)). When the designer needs a fact of the code the map does not hold, it does not go reading for it: it ends its turn with `Needs explore: <question>`, `/bdk:design` sends the question to the code explorer (the same agent, continued with `SendMessage`, or a new one on resume), which writes the answer to `R/explore/followup-NN.md`, adds it to the index and hands the file to the designer; the fix after a failed verification asks the same way. So every fact the design rests on is in `R/explore/`, where the verifier and the plan read it.

```mermaid
flowchart TB
  DR["/bdk:design-architecture<br/>bdk:designer"] -->|"Needs explore:<br/>a question"| DS["/bdk:design"]
  DS -->|"Follow-up NN,<br/>SendMessage"| EX["/bdk:explore<br/>bdk:explorer"]
  EX --> FU[("R/explore/followup-NN.md,<br/>R/explore/index.md")]
  FU -->|"Explored: the file,<br/>SendMessage"| DR
```
 The verifier is one agent continued with `SendMessage` across passes, so it keeps the context of what it checked. A revision, `/bdk:design <change> <request>`, runs the designer alone, also on a published design; the verifier runs once a `/bdk:design <change>` without a request publishes it.

A Change without a design takes none of this: `/bdk:plan #<n>` opens it with intake and plans it straight away, its parts owning its acceptance criteria ([ADR-0038](../../adr/0038-design-or-straight-to-the-plan.md), [ADR-0040](../../adr/0040-one-intake-two-entry-points.md)).

```mermaid
flowchart TB
  IN["#n or an intent:<br/>/bdk:intake<br/>Agent bdk:intake, haiku"] -->|"R/issue.md: Proposal,<br/>R/source/issue.md"| EX
  EX["bdk:explorer agents, one message:<br/>/bdk:explore,<br/>/bdk:explore-prior-art,<br/>/bdk:recon with an AC,<br/>/bdk:explore-product with tools.e2e,<br/>/bdk:explore-ui for a UI Change"] -->|"design-code.md,<br/>design-prior-art.md,<br/>design-recon.md,<br/>design-product.md,<br/>design-ui.md"| IX
  IX["R/explore/index.md"] --> UI
  UI["/bdk:design-ui, a UI Change only<br/>bdk:ui-designer, its frontiers first"] -->|"user experience,<br/>R/design/ui/*.html"| DR
  DR["/bdk:design-architecture<br/>bdk:designer;<br/>first frontier: missing<br/>or vague AC"] -.->|"a frontier,<br/>Needs user: SL-n"| Q(["grilling in the conversation<br/>policy.questions"])
  Q -.->|"your reply,<br/>SendMessage"| DR
  DR -->|"R/issue.md: scenarios,<br/>key decisions;<br/>a split: R/design/split.json"| VER
  VER["/bdk:verify-design<br/>Agent bdk:verifier, opus"] -->|"R/design/verify-N.md"| V{{"verdict"}}
  V -->|"FAIL,<br/>budget left"| FIX["the designers fix<br/>Must address"]
  FIX -->|"SendMessage to<br/>the same verifier"| VER
  V -->|"FAIL,<br/>budget spent"| STOPB["stop,<br/>nothing published"]
  V -->|"PASS"| PUB["scope changed:<br/>intent page opened"]
  PUB --> SY["an intent: tracker create;<br/>bdk tracker sync<br/>--publish design:<br/>BDK design comment,<br/>R/design/published.md"]
  SY -.->|"design/split.json"| SP["bdk tracker split,<br/>a run directory<br/>per sub-issue"]
  SY --> AA["bdk adr accept:<br/>proposed ADRs accepted,<br/>issues set"]
  SP -.-> AA
  AA --> NX(["report: you start<br/>/bdk:plan, or revise:<br/>/bdk:design<br/>&lt;change&gt; &lt;request&gt;"])
  NX -.->|"a revision request"| REV["/bdk:design-architecture<br/>with the request"]
  REV -.->|"/bdk:design &lt;change&gt;"| VER
```

Every block runs in the foreground: `/bdk:design` waits for each one before the next step.

**The user experience.** `policy.design.ux` decides whether it is designed: under `auto`, the default, the UI explorer starts beside the others when `tools.e2e` has a `browser` item, or alone after them when the code map marks a UI surface (`ui: yes` in its front matter); it writes nothing when the Change touches no screen. `on` designs it for every Change, `off` never. With `R/explore/design-ui.md`, `/bdk:design-ui` on `bdk:ui-designer` writes `## User experience` into the issue: each changed flow, the loading, empty, error and success states of each screen, what you see when something fails, the accessibility each new control needs, and HTML mockups `R/design/ui/*.html` for a layout prose leaves open, opened in the browser beside the question. It grills you the same way, with questions `U1`, `U2`, ... under `Grilling: UI frontier <n> of <change>`, recorded in `R/design/grilling-ui.md`, and its rounds end before the first architecture round, so you never answer two frontiers whose answers depend on each other. A data, API or storage need it finds goes under `### Needs from the architecture`, for the designer to decide. The designer then writes a scenario for each state the section names, and the verifier fails a state with no scenario, a need with no decision and a claim about a screen today the UI map does not hold. A Change without the UI map runs no `/bdk:design-ui` and is asked no UI question. The eval sandbox cannot bind a port, so the evals check the code-reading path of the UI explorer; looking at the running page is checked by hand.

The designer **grills** you in the conversation ([ADR-0033](../../adr/0033-design-asks-by-grilling.md)). It maps the decisions as a tree, each with the decisions it depends on, and asks only the frontier: every question whose prerequisites you have answered. Besides the open decisions, the frontier holds the assumptions it took from the code, a convention, an ADR or a rule, each with its source (`file:line` or rule id), terms that clash with the glossary or are fuzzy, and invented edge cases that force a boundary between concepts. Each question is numbered across the design (Q1, Q2, ... on through later frontiers), carries the recommended answer and is worded so "yes" takes it. The designer ends its turn with the frontier under `Grilling: frontier <n> of <change>`; `/bdk:design` shows it as it is and sends your reply to the same designer with `SendMessage`. An answer that opens something new (a note, a scope change, a clash with a rule) goes to the next frontier; there is no limit on frontiers, and the design is written when the frontier is empty. Every frontier and every answer go to `R/design/grilling.md`, so a design resumed in a new session never asks an answered question again, and the verifier fails a design that contradicts one of your answers.

When you ask for a page ("page" in a reply, or in your request), the designer writes the frontier as a Lavish page, opens it and hands back; `/bdk:design` waits on the page (`lavish-axi poll`) and passes your answers on. Later frontiers come on a page too until you ask for the conversation again. When you stop the wait (for a summary, say), the answers you give on the page stay queued, and `/bdk:design <change>` picks them up.

Every question on a page is a card you can decide from without opening the proposal or the code: **Context** says what the proposal says and what the code does today, with `file:line`; **Options with consequences** gives each option's cost, risk, what it leaves uncovered and what it breaks; **Recommendation** names the option the designer would take and why. The designer checks each card before the page opens, also a page it opens again on resume, and fixes a card that lacks one of them. The page is in the language you write in: `/bdk:design` tells the designer; its look follows Lavish's own design guidance.

**Missing or vague acceptance criteria.** When `### Acceptance` says `None.` (an intent, or an issue that states no criteria) or holds an AC with no result a test can compare, the designer's first frontier grills them, each question with a recommended criterion a test can compare. Each AC you confirm is written under `### Acceptance` and logged as a scope-log entry `By: user` whose `Why:` starts with `grilled:`; the intent page does not show such an entry as a scope change, since it is the first statement of the criteria, not a change of them. When you drop an AC the issue stated, the designer adds `### Out of scope` to the proposal. Under `decide-and-record` a missing AC is never decided: the designer appends an open entry `By: needs-user` and the design stops.

The designer reads the proposal's `### Acceptance` in `R/issue.md`, the source `R/source/issue.md`, `R/scope-log.md` and `R/explore/index.md`, and answers every AC in the issue's `## Acceptance scenarios` and `## Key decisions`. An answer of yours that changes an AC is a new scope-log entry (`Stage: design`, `By: user`), and the AC under `### Acceptance` is struck and rewritten naming it. Under `decide-and-record` the designer never changes an AC: it appends an open entry `By: needs-user` and ends with `Needs user: SL-n`, and `/bdk:design` stops there; the next `/bdk:design <change>` in a session that can ask puts that entry first.

The designer also proposes what the change does to the living documentation, under `### Living documentation` of the key decisions ([ADR-0028](../../adr/0028-product-drops-openspec-for-adrs-glossary-c4-and-tracker-specs.md), "Upkeep"): each decision that meets the ADR bar becomes an ADR written now with `status: proposed` (through `/bdk:adr`), each new or changed module a module-map entry and each new domain term a glossary entry. The verifier fails a design that leaves one out. Publishing the design accepts its ADRs with `bdk adr accept` and sets their `issues` (the sub-issues after a split); a revision request that drops one makes the designer delete it with `bdk adr reject`. The map and glossary entries are written by the part that builds the module or brings the term.

When the log holds a change since the last publication (an entry whose `Why:` starts with `grilled:` does not count), `/bdk:design` opens the intent page `R/design/intent.html` in your browser as it publishes, and asks nothing: the intent with every changed word struck, one card per change with why and the options, a table of every AC before and after, and the flow before and after. The designer writes it in intent page mode; its `bdk-scope-log` meta names the last entry it shows, so a stale page is written again.

An answer that widens or narrows what the Change does changes `## Proposal` too: the designer owns that edit and records it under the decision as `Scope changed by the user:`. An answer against the issue's acceptance signal or a project rule (`CLAUDE.md`, `.claude/rules/`, the rules `bdk rules for` prints) is asked once more, quoting the rule; when you keep it, the decision records a `Deviation:` line, which the report names.

A decision the designer takes without you (by `policy.questions: decide-and-record`, when it takes the recommended answer) carries a `Decided without the user:` line under it in `## Key decisions`. These three lines, `Decided without the user:`, `Scope changed by the user:` and `Deviation:`, are what the report lists, and `/bdk:close` copies every `Decided without the user:` line into the pull request.

A passing design is published, never put to an approval question ([ADR-0041](../../adr/0041-design-and-plan-as-tracker-comments.md)): you approve it by starting `/bdk:plan <change>`, and change it with `/bdk:design <change> <revision request>`. In this order, `/bdk:design` creates the issue with `bdk tracker create` for a Change opened from an intent (no `R/issue.json` yet; its body, `R/design/issue-body.md`, is the intent and the acceptance criteria), runs `bdk tracker sync --publish design`, which adds `issue.md` as the `BDK design` comment of the issue, or edits that comment in place, and writes `R/design/published.md` (the comment, `scope_log: SL-n`, the input), creates the sub-issues of a split, and accepts the proposed ADRs. The issue's body is never written. A publication that fails writes no record, and the next `/bdk:design <change>` publishes again. On `env/comment-changed` (someone edited the `BDK design` comment on the tracker since the run read it) the tracker wins: `/bdk:design` runs `bdk tracker fetch`, which rebuilds `issue.md` from the comment and keeps the run's version as `R/replaced/issue.md`, and stops; the next `/bdk:design <change>` verifies the tracker's version and publishes it.

A change too large for one pull request (more than one reviewable pull request's worth, or deliverables that can land apart) gets a split proposal from the designer: a decision `D<n>: Split into sub-issues`, `## Acceptance scenarios` saying `Split into sub-issues.`, and `R/design/split.json` with a body file `R/design/sub-<key>.md` per piece, which the verifier checks with the rest. To keep it one change, ask for it with a revision request, and the designer drafts it again. When the design is published, `/bdk:design` runs `bdk tracker split`; the parent keeps the proposal and the key decisions, and its `BDK design` comment the whole design. Each sub-issue becomes a Change of its own, `.bdk/runs/<change>-<key>/`, fetched: one with `design: none` gets a `design/published.md` naming `parent: <change>`, so it starts at the plan, and one with `design: full` a `design/parent.md`, so it starts at design; `bdk run status` counts the parent done, and `/bdk:plan <change>` names `/bdk:plan <change>-<key>` for each sub-issue instead of planning ([sub-issues](./tracker-specs.md#sub-issues)).

The verifier budget is `policy.budgets.verifier` (default 3) passes per run. On a new start, `/bdk:design` skips every step whose file exists:

| Files found | Starts at |
|---|---|
| `design/published.md`, not stale | nothing: reports the published design |
| no `issue.md`, or no `## Proposal` in it (an issue or an intent given) | `/bdk:intake` |
| no `explore/design-code.md` and no `## Key decisions` in `issue.md` | the explorers |
| no `## Key decisions` in `issue.md` | `/bdk:design-architecture` |
| no `verify-N.md` | `/bdk:verify-design` |
| last `verify-N.md` is `FAIL` | `/bdk:design-architecture` fix, then `/bdk:verify-design` |
| last `verify-N.md` is `PASS` | the publication |

## `/bdk:plan`

```mermaid
flowchart TB
  L00["#n: /bdk:intake<br/>Agent bdk:intake, haiku"] --> L0
  L0{{"design finished,<br/>or none and an AC?"}} -->|"no"| LS0["stop: /bdk:design first<br/>(it grills a missing AC)"]
  L0 -->|"yes"| EXP["/bdk:plan-explore-check"]
  EXP -->|"follow-ups answered"| DRAFT["/bdk:plan-draft<br/>bdk:planner"]
  DRAFT -->|"R/plan/parts/NN.md"| CHECK["bdk plan check<br/>waves, sizes"]
  DRAFT -.->|"a gap of the design"| LS1["stop: answer it<br/>in /bdk:design"]
  CHECK -->|"exit 1, first time"| DRAFT
  CHECK -->|"exit 1 again"| LS2["stop: limits are<br/>plan.part.*"]
  CHECK -->|"exit 0"| VP["/bdk:verify-plan<br/>per group + --cross,<br/>or --recheck<br/>bdk:verifier, opus"]
  VP -->|"share reports"| JP["/bdk:judge-plan<br/>bdk:judge, fable"]
  JP -->|"R/plan/verify-N.md"| V{{"verdict"}}
  V -->|"FAIL, budget left"| FIXP["/bdk:plan-draft<br/>fixes blocking"] --> CHECK
  V -->|"FAIL, budget spent"| LS3["stop"]
  V -->|"PASS"| PUBP["bdk tracker sync<br/>--publish plan:<br/>BDK plan comment,<br/>R/plan/published.md"]
  PUBP --> DONE["next: /bdk:execute"]
```

`/bdk:plan #<n>` (or an issue URL) first runs `/bdk:intake` and takes the Change its reply names; `/bdk:plan <change>` plans an open Change. A Change without a design is planned from its acceptance criteria as the issue states them, with no question asked: its parts own its `AC-<n>` and follow its `### Binding for the plan`, and `/bdk:verify-plan` checks each AC against `R/source/issue.md` word for word, no source item left out. Without an AC the plan stops and names `/bdk:design <change>`.

"Design finished" means `issue.md` holds `## Acceptance scenarios` and `## Key decisions` and a current `design/published.md` stands for it: a published design needs no report of its own (a run rebuilt from the tracker, or a sub-issue's, whose planner and verifier also read the key decisions of the parent named by `parent` in its `design/published.md`). A Change split into sub-issues is not planned: `/bdk:plan` names `/bdk:plan <change>-<key>` for each. The verifier runs each `bdk` call as a Bash command of its own, so your permission rule for `bdk` covers it; when a call it needs is still denied, it writes no report, and `/bdk:plan` stops and shows the denied command instead of a verdict. On a new start, `/bdk:plan` starts at the draft (no part), the check (parts, no report), the fix (last report `FAIL`), the publication (last report `PASS`, no current `plan/published.md`) or the report (a current `plan/published.md`).

Before the draft, `/bdk:plan` makes sure the exploration is enough to plan: a Change planned straight from its issue gets the code map and the prior art first, `/bdk:plan-explore-check` rates the explore index per dimension (`modules`, `callers`, `tests`, `prior-art`, `building-blocks`, `constraints`) as enough, partial or missing, and the explorer answers each follow-up it orders, at the level of a part. The check runs once per Change.

A verification pass is shared out ([ADR-0042](../../adr/0042-plan-verification-in-shares-rated-by-a-judge.md)): `bdk plan check` cuts the parts into verify groups, each within `plan.verify.max-context-tokens` (120000) of parts and the files they list, and `/bdk:plan` starts one verifier per group and one cross-part verifier in one message, each writing a share report under `plan/verify-N/`. The `bdk:judge` (`models.judge`, fable) then rates each remark blocking, non-blocking or wrong against the code and writes `plan/verify-N.md`: only blocking remarks fail the pass and go back to the planner, a wrong one is rejected with its evidence. The planner fixes only those, writes the places it changed to `plan/fixed-N.md`, and the next pass is one recheck verifier that reads only those places, so a fix never draws new remarks on text nobody touched. `policy.budgets.verifier` counts passes. The plan ends with `plan/overview.md`: a TL;DR of at most five lines, the risks, the choices the planner made and what it left outside the acceptance criteria. The verifier runs each `bdk` call as a Bash command of its own, so your permission rule for `bdk` covers it; when a call it needs is still denied, it writes no report, and `/bdk:plan` stops and shows the denied command instead of a verdict. On a new start, `/bdk:plan` starts at the draft (no part), the check (parts, no report), the fix (last report `FAIL`) or the report (last report `PASS`).

A plan whose last report passes is published, never put to an approval question: `bdk tracker sync --publish plan` adds `plan/overview.md`, `checklist.md` and every part, each in a fence, as the `BDK plan` comment, or edits it in place, publishes `issue.md` as the `BDK design` comment when that comment does not hold it yet (a Change planned straight from its issue), and writes `R/plan/published.md`. `bdk run status` keeps the Change at the plan until then (`the plan is not published`). A plan larger than a comment allows stops with `env/comment-too-long`; on `env/comment-changed` `/bdk:plan` fetches, as `/bdk:design` does.

A gap of the design is a choice about what the product does that the issue's scenarios and key decisions leave open: a case a new behaviour reaches counts even when no scenario names it, when its answers differ in a way you would care about, such as whether `--out <path>` overwrites a file that already exists. Ordinary input handling that the Change's error rules settle by analogy is the planner's choice, not a gap. `/bdk:plan-draft` names each gap in its reply and decides none; `/bdk:plan` then stops before any verifier pass, quotes the gaps and names `/bdk:design <change>`. Behaviour the Change does not touch is not a gap and stays as the code has it.

## `/bdk:execute` and the `/bdk:execute-waves` lead

`/bdk:execute` is thin: it starts one `bdk:lead` with the stage skill `/bdk:execute-waves` and passes the result on. The lead is the only writer of `state.json` and the only agent that commits. It builds every part in your checkout, on the Change branch, the parts of a wave at the same time: no part runs in a git worktree, and nothing is merged ([ADR-0043](../../adr/0043-parallel-parts-in-one-checkout.md)).

The stage builds every part of the plan and takes no part id: called with one (`/bdk:execute add-csv-export 01`) or asked for one part, it starts no lead and names [`/bdk:implement-part`](/bdk/reference/skills#implement-part) `<change> <part-id>`, the block that builds one part, uncommitted.

```mermaid
sequenceDiagram
  actor U as user
  participant M as /bdk:execute
  participant L as bdk:lead
  U->>M: /bdk:execute change
  M->>M: plan parts exist?<br/>bdk run status
  M-)L: Agent: /bdk:execute-waves<br/>(background)
  Note over M: ends its turn, waits
  L->>L: part by part: implement,<br/>conform, commit,<br/>a wave check per wave
  L--)M: R/execute/result.md
  alt Status: done
    M->>U: next: /bdk:auto-review
  else blocked,<br/>decide-and-record
    M->>U: blockers, no retry
  else blocked,<br/>questions: stop
    M->>U: retry the blocked<br/>parts?
    U-->>M: retry
    M->>L: SendMessage: run again
  end
```

Inside the lead, waves run in order and the parts of a wave at the same time, at most [`execution.max-parallel`](/bdk/reference/settings#execution-max-parallel) at once, in rounds: the implementers of the running parts start in one message, then the conformers of those that are done in one message, then the lead commits each passed part alone, in ascending id, and a failed part goes into the next round:

```mermaid
flowchart TB
  W0["bdk plan check parts --json<br/>waves"] --> W1{{"wave: null, or<br/>a frontmatter problem?"}}
  W1 -->|"yes"| BL0["blocked: fix the plan"]
  W1 -->|"no"| W2["clean tree (or the earlier<br/>work of the wave's parts),<br/>Change branch"]
  W2 --> W3["take the next wave<br/>with a part or its check not done,<br/>record its base in state.json"]
  W3 --> W5["a round: implementers of the<br/>running parts in one message,<br/>then their conformers,<br/>then a commit per passed part<br/>(next diagram)"]
  W5 --> PB{{"part blocked?"}}
  PB -->|"no: parts left<br/>in the wave"| W5
  PB -->|"yes: no new part starts;<br/>running parts finish,<br/>its work left uncommitted"| RES
  PB -->|"no: wave built"| WC["wave check<br/>bdk check prepare wave-N<br/>--at wave --changed base,<br/>each line a Bash call,<br/>bdk check record<br/>red: /bdk:repair-wave,<br/>lead commits the repair"]
  WC --> NW{{"wave check<br/>blocked?"}}
  NW -->|"no, waves left"| W3
  NW -->|"yes, or no wave left"| RES["write R/execute/result.md<br/>Status: done or blocked"]
```

Every part runs where your project is installed: its dependencies, env files, database and ports, and warm tool caches. The parts of one wave list disjoint files (`bdk plan check` reports a file two of them list as `shared-file`), so their implementers never write the same file. Each worker reads and checks only its own part's files: its part check takes the paths of its part that changed (`--scope`), not every change against `HEAD`, which would include the other parts' half-done work. The lead commits a part with `git add -A --` and that part's paths, so a commit never holds another part's work, and stops before any commit on a changed path that belongs to no part of the wave. A wave of independent parts takes about as long as its longest part.

A blocked part starts no further part; the parts already running finish and are committed, since their files are not the blocked part's. Its files stay uncommitted in your checkout; the next `/bdk:execute` continues from them, and stops only on changes outside the `files` of the wave's unfinished parts. [`execution.parallel`](/bdk/reference/settings#execution-parallel) `false` builds the parts one at a time in ascending id, each on the commits of the ones before it, for a project whose tests share state, such as a database, a port or a fixed output file; a wave with a `shared-file` problem (fix parts of a review round that share a file) is built that way too.

Each part goes through these attempts. The checks each worker runs are in the boxes; [Where execute runs your checks](#where-execute-runs-your-checks) has the details:

```mermaid
flowchart TB
  IMP["Agent bdk:implementer<br/>/bdk:implement-part<br/>attempts + 1<br/>in state.json"]
  IMP --> RED["acceptance tests,<br/>written first<br/>bdk check prepare NN-red<br/>--at part --kind test<br/>--tests the new tests,<br/>each line a Bash call,<br/>bdk check record<br/>each red for<br/>the right reason,<br/>green if marked<br/>behaviour present"]
  RED --> BUILD["build the tasks"]
  BUILD --> PC["pick the tests:<br/>acceptance, of changed<br/>modules, E2E of<br/>touched flows<br/>bdk check prepare NN<br/>--at part --scope its changed files<br/>--tests the picked tests,<br/>each line a Bash call,<br/>bdk check record<br/>red: fix, run again<br/>3 runs in all"]
  PC -->|"R/execute/part-NN.md"| RI{{"part report"}}
  RI -->|"plan-defect or environment"| PB["part blocked"]
  RI -->|"other: checks<br/>still red,<br/>or no report"| RETRY
  RI -->|"done: checks green"| CONF["Agent bdk:conformer<br/>/bdk:conform-part<br/>fixes what keeps<br/>behaviour"]
  CONF --> CC["conform checks, only<br/>after an edit<br/>bdk check prepare conform-NN<br/>--at part --scope its changed files<br/>--tests the picked tests,<br/>each line a Bash call,<br/>bdk check record<br/>red after a fix:<br/>that fix undone"]
  CC -->|"R/execute/conform-NN.md"| RC{{"conform verdict"}}
  RC -->|"FAIL: a check red,<br/>a task left,<br/>or no report"| RETRY{{"attempts left?<br/>policy.budgets.part-attempts,<br/>default 3"}}
  RETRY -->|"yes (the last one on<br/>policy.escalation.model<br/>and .effort)"| IMP
  RETRY -->|"no"| PB
  RC -->|"PASS"| COM["lead commits the part,<br/>state.json: done"]
```


One part, step by step inside its two worker agents:

```mermaid
sequenceDiagram
  participant L as bdk:lead
  participant I as implementer
  participant F as conformer
  participant B as bdk CLI
  L->>I: part NN,<br/>--run-dir
  I->>B: bdk rules for --stage execute
  I->>I: check the task contracts<br/>(a plan defect stops here)
  I->>B: bdk check prepare<br/>NN-red --at part<br/>--kind test --tests
  I->>I: each printed line<br/>as its own Bash call
  I->>B: bdk check record NN-red<br/>--exit kind-tool=code
  Note over I,B: acceptance tests must be red
  I->>I: build the tasks, pick the tests
  I->>B: bdk check prepare NN<br/>--at part --scope<br/>--tests,<br/>lines, record (up to 3 runs)
  I-->>L: R/execute/part-NN.md
  L->>F: part NN, --run-dir
  F->>B: bdk rules for<br/>--stage execute
  F->>F: fix what keeps behaviour,<br/>leave the rest
  F->>B: bdk check prepare<br/>conform-NN, lines, record<br/>(only after an edit)
  F-->>L: R/execute/conform-NN.md
  L->>L: git add -A -- its paths,<br/>git commit
```

### Where execute runs your checks

Every check of the execute stage runs your `tools.test`, `tools.lint` and `tools.build` commands (the [`tools`](/bdk/reference/settings#tools) items) in three steps. `bdk check prepare` picks the items and prints, for each, the line to run: your command as configured, stdin closed, its whole output into a file under `R/checks/<id>/` (`npm run test:e2e -- e2e/checkout.spec.ts </dev/null > .bdk/runs/<change>/checks/02/test-playwright.txt 2>&1`), with the Bash timeout of the call. The agent that needs the check runs each line as its own Bash call, so its transcript shows your real command, how long it ran and its exit code. Then `bdk check record` takes each exit code and writes the result `R/checks/<id>.json` and prints the last lines of each red check. No agent runs a test, linter or build command other than a printed line ([ADR-0011](../../adr/0011-checks-only-through-bdk-check.md)). Next to your lint items, `bdk check prepare` plans BDK's own check of the living documentation: the item `bdk-adr` runs `bdk adr check` (frontmatter, layout, numbering, a stale index, supersession, `implemented-by`) when the `docs.adr.dir` directory exists, and the item `bdk-arch` runs `bdk arch check` when the architecture doc exists. The lines run one after another, never in parallel or in the background, and every line runs, also after a red one, so one turn fixes every red check; a line nobody ran is recorded as `not-run`, which is red. A resumed or another agent reads `R/checks/<id>.json` instead of running the suite again. Each check names its check point with `--at`, and runs only the items whose `when` holds that point, plus the items without `when` ([check points](/bdk/guide/configuration#a-web-app-with-a-browser-e2e-check)). Four checks, in this order:

| Run | Who, when | Point, files | When it is red |
|---|---|---|---|
| `NN-red`<br/>test only | `bdk:implementer`, [`/bdk:implement-part`](/bdk/reference/skills#implement-part) step 4, before any code | `part`, the new acceptance tests (`--tests`) | expected: each test must fail because the behaviour is missing, its own failure seen, in the output file when the last 20 lines printed under the red check do not show it; a broken test is fixed and run again. No `tools.test` item at `part` for these files blocks the part (`environment`) |
| `NN` | `bdk:implementer`, step 6, once the tasks are built | `part`: test items the tests it picked (the acceptance tests, the existing tests of the modules it changed, the E2E specs of the flows it touched); lint and build items the part's files it changed (`--scope`) | fix and run again, three runs in all; still red, the run ends as a blocker (`other`) and the lead retries the part. No `Status: done` without a green run |
| `conform-NN` | `bdk:conformer`, [`/bdk:conform-part`](/bdk/reference/skills#conform-part) step 5, only when it edited a file | `part`: test items the implementer's picked tests plus those of the modules it edited; lint and build items the part's changed files (`--scope`) | a fix that broke it is undone; still red, the verdict is `FAIL` and the lead retries the part. With no edit it runs nothing and names `NN` unchanged |
| `wave-N` | `bdk:lead`, [`/bdk:execute-waves`](/bdk/reference/skills#execute-waves) step 6, once every part of the wave is committed on the Change branch | `wave`, the files changed since the wave's base, test items too (no picked tests: the wave runs whole suites) | `bdk:implementer` with [`/bdk:repair-wave`](/bdk/reference/skills#repair-wave) repairs what two parts broke together and the lead commits it; still red, one more repair on `policy.escalation.model`, then the wave is blocked and no later wave starts |

**Which files a check covers.** `--changed <ref>` hands the check the files git reports changed against `<ref>`, untracked ones included. `--tests <path>` hands test items the tests the agent picked instead, so what runs follows what the part should prove, not only what it changed: a change to `src/checkout.ts` runs `e2e/checkout.spec.ts` when the implementer picks it, and a part that picks no E2E spec runs no E2E suite. An item whose `command` holds `{files}` gets the files its `paths` match, and is skipped when none matches; an item with `paths` and no `{files}` runs its whole command only when one of its files changed; any other item runs its whole command ([configuration](/bdk/guide/configuration#examples)). A part's checks cover the files it changed against `HEAD`, the commit of the part before it; the wave check is the first run on all the parts of a wave together.

**Long commands.** The Bash tool ends a call after 600 seconds unless `BASH_MAX_TIMEOUT_MS` raises its cap. An item with a longer `timeout` gets a note in the plan naming the value to set, and `/bdk:setup` sets `env.BASH_MAX_TIMEOUT_MS` in `.claude/settings.json` for it ([configuration](/bdk/guide/configuration#long-checks)).

**In one call, on your opt-in.** With [`execution.checks`](/bdk/reference/settings#execution-checks) `cli` in your own layer (`.bdk/settings.local.yaml` or the global file), each check is one call instead: `bdk check run` takes the same flags, plans the same lines, runs them itself from the project root one after another, and writes the same `R/checks/<id>.json` and output files. Each line runs in its own process group, killed at its timeout and when it exits, so nothing it started keeps running. The lines of one call share the Bash cap less 10 seconds; a line the cap leaves no time for is `not-run`, and the agent then runs the check in the three steps. The trade: your transcript shows `bdk check run`, not your commands, and your permission rules and hooks do not see them ([ADR-0046](../../adr/0046-opt-in-check-run-in-one-call.md)).

**Where a slow suite runs.** Keep the fast checks of the changed files at `part`, the main test suite and the type check at `wave`, and the slow suites, a whole Playwright suite and the build at `review`: the first round of [`/bdk:auto-review`](#bdk-auto-review) runs them (`bdk check prepare round-N --at review`, the lines, `bdk check record --round N`), where a red check is a `blocker` finding. A Change you take from `/bdk:execute` straight to a pull request has passed its part and wave checks only.

## `/bdk:auto-review`

Rounds and fix passes each run in a fresh `bdk:lead`; triage and fix planning run in the main thread. Round 1 reviews the whole Change, a later round only the fix commits of the round before. The review fixes nothing in place: each finding decided `fix` becomes a task of a fix part that the execute lead builds test-first, and every fix pass is reviewed by the next round ([ADR-0013](../../adr/0013-review-fixes-as-fix-parts.md)).

```mermaid
flowchart TB
  RND["/bdk:review-round N<br/>Agent bdk:lead"] -->|"round-N/review.md"| TRI
  TRI(["/bdk:triage<br/>Skill, main thread<br/>policy.gates.review"])
  TRI -->|"a finding left<br/>undecided"| WAITU["stop until<br/>the user decides"]
  TRI --> FIX{{"a fix decision?"}}
  FIX -->|"yes"| PF["/bdk:plan-fixes<br/>Skill, main thread"]
  FIX -->|"no"| OK["review/result.md<br/>Status: done"]
  FIX -->|"yes, N at<br/>the budget"| BLK["review/result.md<br/>Status: blocked"]
  PF -->|"a finding<br/>Not planned"| BLK
  PF -->|"fixes/parts/NN.md"| FP["/bdk:execute-waves<br/>on the fix parts<br/>Agent bdk:lead"]
  FP -->|"fixes/result.md<br/>blocked"| BLK
  FP -->|"fixes/result.md<br/>done"| NEXT["N + 1: review only<br/>the fix commits"]
  NEXT --> RND
```

The budget is `policy.budgets.review-rounds` (default 3); at the last round triage runs with `--last-round`.

The status of `review/result.md` comes from the round files only: `/bdk:auto-review` takes no defect from a worker's reply or from code it read, so a defect counts once a reviewer logs it, and one no log holds neither blocks the stage nor appears in the result or the reply.

On a new start, `/bdk:auto-review` finds its place from the files of the last round: no round or a round without `review.md` runs the round, an undecided finding runs triage, a round without `fixes/index.md` plans the fixes, and an unfinished `fixes/result.md` runs the fix pass again.

Triage policy, which decides in auto mode and is the preselected recommendation in manual mode:

| Level (set by the judge) | Decision | With `--last-round` |
|---|---|---|
| `blocker` | `fix` | `fix` |
| `should-fix` | `fix` | `defer` |
| `nice-to-have` | `defer` | `defer` |
| `not-a-problem` | `accept` | `accept` |

## `/bdk:review-round` (lead skill)

```mermaid
flowchart TB
  G["bdk:lead: bdk git groups --record<br/>R/review/round-N/groups.json"] --> CP["bdk check prepare round-N<br/>--at review --changed base"] --> S3
  subgraph S3["step 3, in parallel"]
    direction LR
    RV["/bdk:review-group per group<br/>bdk:reviewer x N"]
    CA["/bdk:comment-audit<br/>bdk:comment-auditor"]
    CK["each printed line<br/>a Bash call of the lead"]
  end
  S3 -->|"every worker returned,<br/>every line ended"| CR["bdk check record round-N<br/>--round N: red checks to the log"] --> S4
  subgraph S4["step 4, in parallel"]
    direction LR
    VF["/bdk:spec-conformance --round<br/>bdk:verifier, opus<br/>round-N/spec-conformance.md"]
    IR["/bdk:review-integration<br/>bdk:integration-reviewer, opus"]
    E2(["/bdk:e2e-check<br/>bdk:e2e-tester, unless only tests<br/>changed since a PASS"])
  end
  S4 -->|"all returned"| JD["/bdk:judge: bdk findings level,<br/>bdk findings report: round-N/review.md"]
  JD --> RM["bdk:lead writes round-N/round.md"]
```

`bdk git groups` gets `--rounds R/review`, so a later round covers only what changed since the round before ([ADR-0014](../../adr/0014-later-rounds-review-the-fix-scope-and-re-run-every-check.md)), and `--plan` with the plan parts (round 1) or the fix parts of the round before, so each group is one part. Next to the group reviewers, `bdk:comment-auditor` runs `/bdk:comment-audit` on the whole range: `bdk git comments` lists every comment the round adds, and each one `BDK-CQ-4` does not allow becomes a finding with its fix, so no reviewer has to notice comments. Every finding lands in `round-N/findings.jsonl`. Each step starts its agents in one message, in batches of `execution.max-parallel` when they number more. The verifier runs the check `/bdk:close` runs before the pull request (`/bdk:spec-conformance`, see below) in every round ([ADR-0015](../../adr/0015-spec-conformance-every-round-and-at-close.md)), so an issue that misses an error message, or an acceptance criterion the code breaks for an input its scenario does not use, becomes a `blocker` finding the fix pass fixes, instead of a stop at close; it reads no E2E results, because the E2E tester logs its own failures. The verifier, the integration reviewer and the E2E tester start together once the group reviewers have returned and the check run is recorded, so your suites and the started product never compete for the same ports or browsers. The integration reviewer gets `--with-spec-conformance`: the verifier follows every scenario and acceptance criterion from its entry point, so the integration reviewer leaves that trace to it and checks what only it finds, a test for each scenario at a level that proves it, the seams between plan parts and behaviour outside the plan; typed by you or started by `/bdk:pr-review`, which runs no spec check, it traces the scenarios and criteria too. None of the three reads another's output: the integration reviewer reads the group findings, not the verifier's findings nor the E2E verdict, so it never waits for the slower verifier (about two minutes on opus), and a problem two of them log is a repeat the judge levels `not-a-problem`. A later round whose fix commits changed only test files (`testsOnly` in `groups.json`, from file names such as `test/`, `__tests__/`, `*.test.*` or `*_test.*`) runs no E2E check when the last E2E verdict passed or was skipped: the product is the one that verdict checked, so the round writes no `round-N/e2e/` and its `round.md` names the verdict it carries over. A fix that touches any other file, or a last verdict `FAIL` or `BLOCKED`, gets the full check. A worker that fails is started once more with the same prompt; a second failure goes under `Gaps` in `round.md`.

## `/bdk:close`

```mermaid
flowchart TB
  C1["tree dirty?<br/>Skill /bdk:commit"] --> C2
  C2["Agent bdk:verifier (opus)<br/>/bdk:spec-conformance<br/>--base origin/&lt;base&gt;<br/>writes R/close/<br/>spec-conformance.md"]
  C2 -->|"FAIL"| CS["stop: push nothing,<br/>name which side to fix"]
  C2 -->|"PASS"| C5["git push -u origin &lt;branch&gt;<br/>never forced"]
  C5 -->|"fails"| CP["stop: committed locally"]
  C5 --> C6["gh pr view, or<br/>gh pr create, body from<br/>R/close/pr-body.md,<br/>Scope changes"]
  C6 --> C9["bdk adr status --issue --pr:<br/>ADRs of the issue get the PR,<br/>status derived; commit, push"]
  C9 --> C8["bdk tracker sync<br/>--publish review --state closed:<br/>BDK review,<br/>R/close/comment.md<br/>names the PR"]
  C8 --> C7["write R/close/pr.md last<br/>(bdk run status<br/>reads it as done)"]
```

Close checks the Change again even when an earlier report passed, since the code may have changed since; the verifier carries the earlier report's ids over. When nothing changed after the last review round (`bdk git scope --rounds R/review` lists no commit and no uncommitted file since it, and `issue.md` and `scope-log.md` still hash to what its report recorded) and that round's spec check passed, the verifier does not trace the scenarios, acceptance criteria and key decisions again: it carries the round's trace over, says so under `## Checked`, and checks only what a round leaves to close, the E2E results and `bdk arch check` and `bdk adr check`. On any verdict but `PASS` it stops before the push, names the report and the side to fix (the code or the spec in `issue.md`), and fixes nothing itself: no code and no line of the issue is edited to make the check pass ([ADR-0015](../../adr/0015-spec-conformance-every-round-and-at-close.md)). Fix that side, then run `/bdk:close <change>` again.

Close also keeps the living documentation current ([ADR-0028](../../adr/0028-product-drops-openspec-for-adrs-glossary-c4-and-tracker-specs.md), "Upkeep"). The verifier runs `bdk arch check` and `bdk adr check`: a red one fails the check, as any red check is a `blocker`. It also compares the diff with the ADRs, the module map and the glossary (rule `BDK-ARCH-8`): a new module, a new domain term or a new decision none of them records is an `L` item of the report, which does not fail the check and goes into the pull request body under `Living documentation`. After the pull request opens, `bdk adr status --issue <issue> --pr <url>` adds it to `implemented-by` of every accepted ADR that lists the issue and derives each status from the states of its issues: `accepted`, `partially-implemented` once one is closed, `implemented` once all are; close commits and pushes that change.

The pull request body says what the Change does, `Resolves #n` for its issue, the names of its acceptance scenarios, the spec conformance verdict, the E2E verdict (with every failed path the review cleared, its path file and finding id, when the verdict is `FAIL`), the number of review rounds, every decision taken without the user by its source, a `Living documentation` part with what the diff left behind, and a `Deferred` part with each deferred finding.

The body's `Scope changes` part copies every entry of the Change's `scope-log.md` in order (id, stage, AC, before, after, why, `By:`), so the reviewer checks the scope against your decisions; `none` without an entry.

Once the pull request is open, `bdk tracker sync --publish review --comment-file R/close/comment.md --state closed` publishes `R/review/result.md` as the `BDK review` comment (`--publish design` when the Change has no review result), edits the `BDK design` comment when a review fix changed `issue.md` since it was published, adds a comment naming the pull request and closes the issue in one write, never touching the issue's body; closing the last open sub-issue closes its parent too. With `tracker.publish: artifacts` the `BDK review` and `BDK design` are issue artifacts ([ADR-0045](../../adr/0045-bdk-documents-as-issue-artifacts.md)). On `env/comment-changed` it syncs again without `--publish`: the tracker's version of the design stays, and the report names that `issue.md` differs from it. A failed sync writes no `pr.md`, so the next `/bdk:close <change>` reuses the open pull request and closes the issue.

## `/bdk:pr-review` and the `/bdk:pr-review-round` lead

Reviews any open pull request in a detached worktree; your own checkout is never touched. It runs no checks and no E2E: the pull request's CI runs the checks, and a teammate's code is not started on your machine. Nothing reaches GitHub before the user confirms.

```mermaid
sequenceDiagram
  actor U as user
  participant M as /bdk:pr-review
  participant L as bdk:lead
  participant W as review<br/>workers
  participant G as GitHub
  U->>M: /bdk:pr-review 7
  M->>G: gh pr view
  M->>M: write pr-7/pr.md<br/>(brief)
  M-)L: Agent:<br/>/bdk:pr-review-round
  L->>G: git ls-remote,<br/>git fetch pull/7/head
  L->>L: detached worktree
  L->>G: bdk tracker fetch<br/>the linked issue
  L->>L: bdk git groups
  L->>W: reviewers,<br/>integration,<br/>judge
  W-->>L: findings.jsonl,<br/>review.md
  L->>L: remove worktree,<br/>result.md
  L--)M: Status line
  M->>U: verdict and every<br/>finding to post
  U-->>M: post, other<br/>verdict,<br/>comment only,<br/>or skip
  M->>G: gh api POST review.json
  M->>M: write posted.md
```

The spec of the pull request's Change is its linked issue: with exactly one linked issue and `tracker.kind` `github`, the lead fetches it with `bdk tracker fetch` into the run directory `pr-<N>/`, which becomes the Change; with none, several, another tracker or a failed fetch, the Change is `none` and the brief alone states the intent. The workers get `--workdir`, `--change` (or `none`) and `--intent pr.md`. The question is skipped under `policy.questions: decide-and-record` or when the request says to post without asking; on your own pull request the review is posted as `COMMENT`.

Several pull requests (`/bdk:pr-review 7 8`) start one lead each in one message, at most `execution.max-parallel`; the reviews are shown when every lead has returned, and one question covers all of them. A lead checks the head with `git ls-remote` and fetches without `FETCH_HEAD`, so leads in one repository do not read each other's head.

`--verify` re-checks your previous review and reviews only the commits added since it. It reads that review from GitHub, from the hidden markers of your own posted review and threads, never from local run files ([ADR-0017](../../adr/0017-pr-review-record-lives-on-github.md)):

```mermaid
sequenceDiagram
  actor U as user
  participant M as /bdk:pr-review
  participant L as bdk:lead
  participant R as reviewers<br/>and judge
  participant G as GitHub
  U->>M: /bdk:pr-review<br/>--verify 7
  M->>G: gh api graphql (reviews, threads)
  M->>M: write pr-7/previous.json<br/>(your open blocker and<br/>should-fix findings)
  M-)L: Agent:<br/>/bdk:pr-review-round<br/>--verify --since<br/>(previous head)
  L->>L: worktree at<br/>the new head,<br/>bdk findings add<br/>each previous<br/>finding
  L->>L: bdk git groups<br/>(previous head)<br/>(origin/base after<br/>a force-push)
  L->>R: review the<br/>new commits,<br/>then judge the<br/>whole round
  R-->>L: findings,<br/>levels,<br/>review.md
  L--)M: Status line
  M->>U: fixed<br/>(not-a-problem),<br/>left and new<br/>findings
  U-->>M: post, other<br/>verdict,<br/>comment only,<br/>or skip
  M->>G: gh api POST review.json<br/>(inline comments on new findings)
  M->>G: resolveReviewThread<br/>for each fixed finding
```

The previous findings go into the round's log before any reviewer starts, and the reviewers, the integration reviewer and the judge then run on the range from the previous review's head to the new head; after a force-push (the previous head is no longer an ancestor) they review the whole pull request. The judge levels the previous and the new findings together, and of two findings that repeat each other it keeps the earlier one. A previous finding the judge now levels `not-a-problem` is fixed; any other level is left. New `blocker` and `should-fix` findings inside the diff become inline comments, as in a review. A left or new `blocker` requests changes. Only threads you opened are resolved, and only after the review is posted.

## `/bdk:debug`

```mermaid
flowchart TB
  G0{{"clean tree for<br/>a new report?"}} -->|"no"| GS["stop: commit or<br/>stash first"]
  G0 -->|"yes"| G1
  G1["Skill /bdk:diagnose-bug<br/>reproduce as a user<br/>(tools.e2e or public interface)<br/>writes R/debug/reproduction.md,<br/>diagnosis.md and the fix Change:<br/>R/issue.md, its issue,<br/>R/plan/parts/01.md<br/>related defects: Related: lines,<br/>not fixed"]
  G1 -->|"too-large"| GL["stop: continue with<br/>/bdk:design &lt;change&gt;"]
  G1 -->|"ready"| G2["tell what will be fixed,<br/>ask nothing;<br/>bdk tracker sync --publish plan:<br/>BDK design and BDK plan comments,<br/>R/design/published.md,<br/>R/plan/published.md"]
  G1 -->|"not-reproduced<br/>or blocked"| GX["stop, nothing<br/>changed"]
  G2 --> G3["git switch -c &lt;change&gt;<br/>when on the base"]
  G3 --> G4["Skill /bdk:execute<br/>reproduction test red,<br/>fix, green, conform"]
  G4 -->|"done"| G5["Skill /bdk:auto-review"]
  G4 -->|"blocked"| G6
  G5 -->|"stops for triage,<br/>no review/result.md"| GR["stop: /bdk:debug &lt;change&gt;<br/>continues once the<br/>findings are decided"]
  G5 -->|"review/result.md"| G6["write R/debug/result.md<br/>next: /bdk:close"]
```

A bug that does not reproduce gets no Change; every reproduced bug, also a one-line fix, gets a one-part fix Change built, reviewed and closed by the normal stages ([ADR-0016](../../adr/0016-bug-fix-is-a-reproduced-one-part-change.md)). The fix Change covers the reproduced bug only: its part owns one acceptance criterion, `AC-1`, the reproduction, whose test the implementer must see red. A related defect `/bdk:diagnose-bug` finds on the way, such as another bug or data the bug already wrote that fixing the cause does not repair, is named and not fixed: a `Related:` line in `diagnosis.md`, an `### Out of scope` line of the proposal and a "Related, not fixed" entry under Risks in the `## Key decisions` of `issue.md`, the summary `/bdk:debug` shows before it builds, and a `Related (not fixed)` line under `## Bug` in `debug/result.md`. Give each its own Change: `/bdk:debug` with its symptom, or `/bdk:plan` or `/bdk:design`.

The fix Change is an issue like any other: `/bdk:diagnose-bug` fetches the reported issue, or creates one from `R/source/proposal.md` when the report was not an issue, and writes both sections of `R/issue.md`, `## Proposal` and `## Key decisions`. `/bdk:debug` tells you what it will fix and asks nothing ([ADR-0041](../../adr/0041-design-and-plan-as-tracker-comments.md)): it publishes the fix Change with `bdk tracker sync --publish plan`, `R/issue.md` as the `BDK design` comment and the part as the `BDK plan` comment, never the issue's body, and the two publication records carry the Change to execute. A publication that fails stops it, and `/bdk:debug <change>` publishes again; on `env/comment-changed` it fetches the tracker's version, keeps the run's under `R/replaced/`, and stops. The fix Change has nothing to commit before execute: its spec and part are under the ignored `.bdk/runs/`.

## `/bdk:diagnose-run`

A block you type after a run, not a stage: it reads how a run went and writes a report, and changes nothing else. The transcripts it reads are large, so its step 0 hands the work to one `bdk:analyst` and waits for it.

```mermaid
flowchart TB
  D0["/bdk:diagnose-run<br/>main thread, step 0"] --> D1["Agent bdk:analyst, sonnet<br/>foreground, models.analyst"]
  D1 --> D2{{"which run?<br/>the change, a session id,<br/>the run's current, or<br/>the only run directory"}}
  D2 -->|"several,<br/>none named"| DS["stop: name them,<br/>write nothing"]
  D2 -->|"found"| D3["bdk diagnostics report<br/>sessions, stages, agents:<br/>wall time, tokens, cost share,<br/>waste leads, cited"]
  D3 -->|"counts, or exit 3:<br/>no transcripts"| D4["read the run files<br/>results, verify reports,<br/>state.json, checks/"]
  D4 --> D5["judge each waste lead<br/>against its transcript lines:<br/>waste, or not waste"]
  D5 --> D6["write R/diagnostics.md<br/>a citation per claim"]
  D6 --> D7["reply: wall, cost,<br/>waste findings, path"]
```

Every number in the report comes from `bdk diagnostics report`; the analyst never counts transcripts itself, and a cost it cannot cite is written as `unknown`. The cost is the host's own, from the last `cost-state` line of the main transcript; each agent gets a share of it by its weighted tokens (input 1, output 5, cache read 0.1, cache write 1.25 for 5 minutes and 2 for 1 hour), so the command holds no price table that could go stale. Without a `cost-state` line (a session that has not ended, or crashed) the tokens are still counted and the cost is `unknown`. Without transcripts (exit 3) the report is written from the run files alone and says under `## Missing data` where the command looked. A session that names no Change gets `.bdk/runs/diagnostics/<session-id>.md`. Run it again at any time: the report is replaced.

## Sources

- `plugins/bdk/skills/{setup,intake,design,plan,execute,execute-waves,implement-part,conform-part,repair-wave,auto-review,review-round,triage,plan-fixes,close,pr-review,pr-review-round,debug,diagnose-bug,diagnose-run}/SKILL.md`
- `plugins/bdk/agents/*.md`
