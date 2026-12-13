# Run state and artifacts - the files every stage writes and reads

Every step writes a file, so a stage can resume and a later stage can read an earlier one. This page shows what lands in `.bdk/runs/<change>/`, who writes it and who reads it.

Notation in the diagrams: see the [glossary](./glossary.md#notation-in-the-diagrams).

## Why every stage writes files

BDK keeps no memory between commands: everything a later step needs is a file. That buys four things:

- **Resume.** A stage starts at its first missing file, so a break, a crash, a closed laptop or a stop for your decision costs nothing: run the same command again.
- **Hand-off.** Each agent starts on a fresh context and gets its input from files the previous one wrote: the explorer's map feeds the design, the implementer's report feeds the conformer, the findings log feeds the judge and triage. Nothing depends on a conversation that is gone.
- **One writer per file.** Every file has one writer (the findings log has many, but each only appends), so parallel agents never overwrite each other, and the state of a Change is never the guess of one agent.
- **A record of why.** Verifier reports, publication records, the findings log and the results keep what was checked, what was decided and by whom (you, or a setting); the pull request body is built from them.

The spec of a Change is `issue.md`, published on its issue as the `BDK design` comment, and its plan is published as the `BDK plan` comment; the issue's body stays as its author wrote it ([tracker specs](./tracker-specs.md), [ADR-0041](../../adr/0041-design-and-plan-as-tracker-comments.md)). Everything under `.bdk/runs/` is git-ignored, local to your checkout: nothing of the spec is committed, and the pull request carries the code. A run directory deleted or lost is rebuilt from the comments by the next `bdk tracker fetch`.

A stage called without a Change name takes the only directory under `.bdk/runs/` other than `pr-<N>/` that holds an `issue.md`; with none or several, it names what it found and stops. You start each stage yourself; there is no queue and no run file ([ADR-0036](../../adr/0036-stages-are-started-by-the-user.md)). Worktrees that share `.bdk/runs/` (a symlink to the main checkout's) never collide: each Change has its own run directory and its own branch.

## Where files live

```text
.bdk/runs/                            git-ignored run state
  <change>/                           R
    state.json                        execute lead (only writer)
    issue.md                          bdk tracker fetch (rebuilt from the BDK design comment);
                                      /bdk:intake writes ## Proposal,
                                      /bdk:design-architecture the scenarios and key decisions
                                      (/bdk:diagnose-bug the proposal and key decisions for a bug)
    issue.json                        bdk tracker (only writer)
    replaced/                         bdk tracker fetch (the run files a BDK comment replaced)
    source/issue.md                   bdk tracker fetch (first fetch), /bdk:intake from an intent
                                      (the source, word for word)
    source/proposal.md                /bdk:diagnose-bug without an issue (the body of the new issue)
    scope-log.md                      /bdk:intake, /bdk:design-architecture (append only)
    explore/index.md                  /bdk:design, /bdk:plan
    explore/design-recon.md           /bdk:recon (in /bdk:design, a Change with AC)
    explore/design-code.md            explore
    explore/design-prior-art.md       explore-prior-art
    explore/design-product.md         explore-product
    explore/design-ui.md              explore-ui (a Change that touches the UI)
    explore/followup-NN.md            explore (a follow-up question of the designer)
    design/parent.md                  /bdk:design (a full sub-issue, at its parent's split)
    design/grilling-ui.md             /bdk:design-ui (each UI frontier and its answers)
    design/ui/*.html                  /bdk:design-ui (mockups)
    design/grilling.md                /bdk:design-architecture (each frontier and its answers)
    design/intent.html                /bdk:design-architecture (intent page mode)
    design/verify-N.md                /bdk:verify-design
    design/split.json, sub-<key>.md   /bdk:design-architecture (a proposed split)
    design/issue-body.md              /bdk:design (the body of the issue of an intent)
    design/summary.html               bdk report html --stage design (/bdk:show-summary)
    design/published.md               bdk tracker sync, bdk tracker fetch; /bdk:design for a
                                      sub-issue with design: none
    plan/parts/NN.md                  /bdk:plan-draft / /bdk:diagnose-bug (01 only)
    plan/explore-check.md             /bdk:plan-explore-check
    plan/overview.md                  /bdk:plan-draft (TL;DR, risks, choices)
    plan/verify-N/<share>.md          /bdk:verify-plan (parts-01-03.md, cross.md, recheck.md, all.md)
    plan/verify-N.md                  /bdk:judge-plan (the pass report)
    plan/fixed-N.md                   /bdk:plan-draft (the places a fix of verify-N.md changed)
    plan/published.md                 bdk tracker sync, bdk tracker fetch
    plan/summary.html                 bdk report html (/bdk:show-summary)
    checklist.md                      /bdk:plan-draft (the items), /bdk:conform-part
                                      (each item's status and evidence)
    execute/part-NN.md                /bdk:implement-part
    execute/conform-NN.md             /bdk:conform-part
    execute/wave-N.md                 /bdk:repair-wave
    execute/result.md                 execute lead
    checks/<id>.json, checks/<id>/    bdk check prepare, record
    e2e/<process>--<path>.md          /bdk:e2e-check run alone (and verdict.md)
    review/round-N/groups.json        bdk git groups --record
    review/round-N/findings.jsonl     reviewers, spec check, e2e, checks, judge, triage
    review/round-N/spec-conformance.md  /bdk:spec-conformance --round
    review/round-N/e2e/               /bdk:e2e-check in the round
    review/round-N/review.md          bdk findings report (judge, triage)
    review/round-N/round.md           /bdk:review-round lead
    review/round-N/fixes/parts/NN.md  /bdk:plan-fixes
    review/round-N/fixes/index.md     /bdk:plan-fixes
    review/round-N/fixes/state.json   execute lead (fix pass)
    review/round-N/fixes/result.md    execute lead (fix pass)
    review/result.md                  /bdk:auto-review
    review/summary.html               bdk report html --stage review (/bdk:show-summary)
    close/spec-conformance.md         /bdk:spec-conformance
    close/pr-body.md, comment.md, pr.md   /bdk:close
    debug/reproduction.md, diagnosis.md, scratch/   /bdk:diagnose-bug
    debug/result.md                   /bdk:debug
    diagnostics.md                    /bdk:diagnose-run (after the run)
  diagnostics/<session-id>.md         /bdk:diagnose-run (a session that names no Change)
  setup/project-map.md                /bdk:explore-project (in /bdk:setup)
  pr-<N>/                             /bdk:pr-review
    pr.md, previous.json (--verify), result.md, worktree/,
    issue.md, issue.json (bdk tracker fetch of the linked issue), review/round-k/{groups.json, previous.json, findings.jsonl, review.md, review.json, posted.md}
```

## Who reads each file later, and why

| File | Written by | Read later by | Why it exists | If you delete it |
|---|---|---|---|---|
| `state.json` | the execute lead only | the lead on a restart, `bdk run status` | each part's status (`pending`, `done`, `blocked`) and attempts, and each started wave's base commit and wave check status | every part counts as pending again, so the next `/bdk:execute` builds the done parts again too |
| `setup/project-map.md` | `/bdk:explore-project` | `/bdk:setup` | how the project builds, tests and runs: rules, hooks, wrappers, suite setup, side effects, CI | rewritten by the next `/bdk:setup` run |
| `source/issue.md` | `bdk tracker fetch` on the first fetch of a run, or `/bdk:intake` from an intent (`# Intent` and your words); never changed later | `/bdk:recon`, `/bdk:design-architecture`, every verifier (`/bdk:verify-design`, `/bdk:verify-plan`, `/bdk:review-integration`, `/bdk:spec-conformance`) | the issue or intent word for word: the reference the `### Acceptance` of `issue.md` is checked against, and where the rest of the issue (scope, context, open questions) is read | the verifiers check against `### Acceptance` and `scope-log.md` alone |
| `issue.md` | `bdk tracker fetch` (the issue's body when there is no `issue.md` yet; rebuilt from the `BDK design` comment when it differs); then `/bdk:intake` (`## Proposal`), `/bdk:design-architecture` (grilled AC under `### Acceptance`), `/bdk:design-ui` (`## User experience`), `/bdk:design-architecture` (`## Acceptance scenarios`, `## Key decisions`), a fix part that corrects a scenario | every stage after intake, `bdk run status` (which sections exist), `bdk tracker sync` (the `BDK design` comment it publishes) | the spec of the Change: what the run works from and publishes; the issue's body is never written ([tracker specs](./tracker-specs.md)) | `bdk run status` puts the Change back to intake; `bdk tracker fetch` rebuilds it from the last published `BDK design` comment, without the edits not published yet |
| `issue.json` | `bdk tracker` only | `bdk tracker sync` and `bdk tracker split`, `bdk tracker check` (the last published design), `/bdk:close` (the issue number) | what the tracker held at the last read or write, its comments included: the base a publication is compared against, so a BDK comment edited on the tracker since stops it (`env/comment-changed`) ([tracker specs](./tracker-specs.md)) | the next `bdk tracker sync` stops with `env/no-local-copy`: fetch the issue again |
| `replaced/` | `bdk tracker fetch` only | you | each run file (`issue.md`, `checklist.md`, a plan part) that a `BDK design` or `BDK plan` comment replaced, as the run had it: the tracker wins, nothing is merged | the run's version of those files is gone |
| `scope-log.md` | `/bdk:intake` (opens it), `/bdk:design-architecture` (append only) | the drafters, every verifier, `/bdk:design` (the intent page, `scope_log` of `design/published.md`), `/bdk:close` (the `Scope changes` part of the PR body) | every change of scope with its stage, AC, before and after, why, options and who decided, and each AC grilled because the issue stated none (`Why: grilled: ...`); an AC changes only through an entry `By: user`, and an open `By: needs-user` entry stops the Change for you | a changed AC has no record, so every verifier reports it as dropped |
| `explore/design-recon.md` | `bdk:explorer` (`/bdk:recon`, started by `/bdk:design` beside the other explorers when `### Acceptance` holds an AC) | `/bdk:explore`, `/bdk:explore-ui`, `/bdk:design-architecture` | whether each conditional or unclear AC holds in the code, with `file:line`, no recommendation; absent when no AC is conditional | the designer works without those facts until the explorers run again |
| `explore/design-code.md` | `/bdk:explore` | `/bdk:design-architecture`, `/bdk:verify-design`, `/bdk:plan-draft`, `/bdk:verify-plan` | the code map the design is grounded in, with front matter (question, summary, stage, covers, files); it covers `modules`, `callers`, `tests` and `constraints` | not regenerated once `issue.md` holds `## Key decisions`; what the designer needs beyond it comes as a follow-up file |
| `explore/design-prior-art.md` | `/bdk:explore-prior-art` (beside `/bdk:explore`) | `/bdk:design-architecture`, `/bdk:verify-design`, `/bdk:plan-draft`, `/bdk:verify-plan` | what the Change can build on: the features of the repository that already do something similar and the building blocks to reuse, each with `file:line`, front matter as the code map, covering `prior-art` and `building-blocks`; the key decision on the base cites it | written with the code map, never regenerated |
| `explore/followup-NN.md` | `/bdk:explore` (a follow-up: the designer ends with `Needs explore: <question>`, `/bdk:design` sends it to the explorer) | `/bdk:design-architecture`, `/bdk:verify-design`, `/bdk:plan-draft`, `/bdk:verify-plan` | the answer to one question the map left out, with `file:line`, and front matter (question, summary, stage, covers, files); a key decision that rests on it names it | asked again by the next design run that needs the fact |
| `explore/design-product.md` | `/bdk:explore-product` (beside `/bdk:explore`, only with a `tools.e2e` item) | `/bdk:design-architecture`, `/bdk:verify-design`, `/bdk:plan-draft`, `/bdk:verify-plan` | how the product behaves today where the Change changes it: per process the commands or requests and what the product showed, with front matter (question, summary, stage, files); absent for a Change that only adds | written with the code map, never regenerated |
| `explore/design-ui.md` | `/bdk:explore-ui` (beside the other explorers with a `browser` item of `tools.e2e`, or after the code map marks a UI surface; never under `policy.design.ux: off`) | `/bdk:design` (whether `/bdk:design-ui` runs), `/bdk:design-ui`, `/bdk:design-architecture`, `/bdk:verify-design` | the screens the Change touches: flows, states today, components and design system, accessibility facts, each with `file:line` or the observed page; absent for a Change that touches no UI | written with the map, never regenerated |
| `explore/index.md` | `/bdk:design`, `/bdk:plan` (rewritten whole) | the drafters and verifiers | one line per file of `explore/` (design and follow-up files): its stage, the dimensions it covers (`modules`, `callers`, `tests`, `prior-art`, `building-blocks`, `constraints`, `acceptance`, `product`, `ui`), its question and summary, so a reader opens only the one it needs and sees whether a dimension is missing | rebuilt by the next design run |
| `design/grilling-ui.md` | `bdk:ui-designer` (`/bdk:design-ui`), as `design/grilling.md` | the UI designer on resume, `/bdk:verify-design` | every UX question it asked you (`U1`, `U2`, ...), in the format of `design/grilling.md` | an answered question is never asked again |
| `design/ui/*.html` | `bdk:ui-designer` (`/bdk:design-ui`), one per option of a layout decision | you (opened in the browser beside the question), `/bdk:verify-design`, `/bdk:plan-draft`, `/bdk:e2e-check` | self-contained HTML mockups of a screen in the states a decision touches; `## User experience` names the chosen one | the section names no picture of the layout; prose stays |
| `design/grilling.md` | `bdk:designer` (`/bdk:design-architecture`), each frontier when it asks it and each answer when it comes | the designer on resume, `/bdk:verify-design` | every question it asked you, numbered across the design: its kind (decision, assumption, term, edge case, scope entry), what it depends on, its source, the recommendation, your answer and whether you took the recommendation; `page:` whether you answer on a Lavish page | an answered question is never asked again ([ADR-0033](../../adr/0033-design-asks-by-grilling.md)) |
| `design/intent.html` | `bdk:designer` (`/bdk:design-architecture` in intent page mode) | you, opened when the design is published | every change of the intent and the AC since intake on one page: struck intent, the AC before and after, a card per change, the flow before and after; its `bdk-scope-log` meta names the last log entry it shows | written again at the next publication with a scope change |
| `design/verify-N.md`, `plan/verify-N.md` | `bdk:verifier` for the design, `bdk:judge` (`/bdk:judge-plan`) for the plan, from the share reports of its pass (a new number per pass) | `bdk run status` (the last one's `verdict`, and whether its `input` is current), the drafter (`verdict: fail` puts it in fix mode), `/bdk:plan` (needs the last design report to pass) | the check's verdict with evidence; their count is the `policy.budgets.verifier` budget | the previous report becomes the last one |
| `design/parent.md` | `/bdk:design`, at the parent's split, for a sub-issue with `design: full`: frontmatter `parent: <change>` | `/bdk:design-architecture`, `/bdk:verify-design`, `/bdk:plan-draft` and `/bdk:verify-plan` | the parent whose key decisions bind the sub-issue's own design | its design is not bound by the parent's decisions |
| `design/issue-body.md` | `/bdk:design`, for a Change opened from an intent | `bdk tracker create` | the body of the new issue: the intent and the acceptance criteria | written again if the issue is not created yet |
| `design/published.md`, `plan/published.md` | `bdk tracker sync --publish` and `bdk tracker fetch` (a rebuild); by hand for a tracker other than GitHub; `/bdk:design` for a sub-issue with `design: none`, at the parent's split, naming `parent: <change>` | `/bdk:design` and `/bdk:plan` (nothing left to run), `bdk run status` (a designed Change passes the design only with a current `design/published.md`, and the plan stage needs a current `plan/published.md`), `/bdk:plan` and the plan blocks (`parent` names the issue whose key decisions bind a sub-issue) | the [publication record](#publication-records): which comment holds the stage's result, the last scope-log entry published, and the input published | the stage publishes again; a current comment is not posted twice |
| `design/split.json` and `design/sub-<key>.md` per sub-issue | `bdk:designer` (`/bdk:design-architecture`), when it proposes a split | `/bdk:verify-design`, `bdk tracker split` when the design is published, `bdk run status` (once the design is published: done, split into sub-issues), `/bdk:plan` (names the sub-issues instead) | the sub-issues of a change too large for one pull request, with their blockers ([sub-issues](./tracker-specs.md#sub-issues)) | `bdk run status` puts the Change back to plan |
| `design/summary.html` | `bdk report html --stage design` (`/bdk:show-summary`) | you, in a browser | the design as one page: the counts and readiness to plan, the intent, the decisions taken without the user, scope changes, risks and the verifier's remarks, then the acceptance criteria, key decisions, living documentation, split and scenarios ([ADR-0044](../../adr/0044-summary-page-rendered-by-the-cli.md)) | rendered again from the run files each time it is shown |
| `plan/parts/NN.md` | `/bdk:plan-draft` (`/bdk:diagnose-bug` writes `01`) | `bdk plan check`, `/bdk:verify-plan`, the execute lead, `bdk run status` | the work in parts, one agent each ([how a plan is cut](./stages.md#how-a-plan-is-cut)) | `bdk run status` puts the Change back to plan |
| `plan/explore-check.md` | `bdk:explorer` (`/bdk:plan-explore-check`), once per Change | `/bdk:plan` (the follow-ups to order), `/bdk:plan-draft` | per dimension whether the explore index is enough to plan, and the follow-up questions; frontmatter `enough: yes` or `no` | `/bdk:plan` checks the exploration again |
| `plan/overview.md` | `/bdk:plan-draft` | you, `/bdk:verify-plan` (cross share), the published plan | the TL;DR of the plan in at most five lines, its risks, the choices the planner made and what it left outside the acceptance criteria | written again with the parts |
| `plan/verify-N/<share>.md` | `bdk:verifier` (`/bdk:verify-plan`), one per share of pass N: `parts-<ids>.md` per verify group, `cross.md`, `recheck.md` after a fix, `all.md` when typed without a share | `/bdk:judge-plan` | the remarks of one verifier, numbered within the share; frontmatter `verdict` | ignored by `bdk run status` |
| `plan/summary.html` | `bdk report html` (`/bdk:show-summary`) | you, in a browser | the plan as one page: counts and readiness, TL;DR, risks and choices, file tree, patterns, waves, coverage heatmap, parts and checklist ([ADR-0044](../../adr/0044-summary-page-rendered-by-the-cli.md)) | rendered again from the run files each time it is shown |
| `plan/fixed-N.md` | `bdk:planner` (`/bdk:plan-draft` fixing `plan/verify-N.md`) | `/bdk:plan` (a recheck pass instead of a full one), the recheck verifier | each blocking item fixed and the part and task it changed | the next pass is a full one |
| `checklist.md` | `/bdk:plan-draft` (the items), `bdk:conformer` (the `Status` and `Evidence` cells of its part's items) | `/bdk:verify-plan`, `bdk:conformer`, `bdk:reviewer`, `bdk:judge`, `/bdk:close` through `bdk run checklist` | what to check in each part after it is built, item by item, with its answer and the evidence ([the rules checklist](#the-rules-checklist)) | `/bdk:close` finds no checklist and closes without it; the plan report turns stale, since the checklist was part of its input |
| `execute/part-NN.md` | `bdk:implementer` | the lead, `/bdk:conform-part`, the implementer's retry | what was built, the checks, a blocker with its evidence | the conformer refuses the part; a retry starts without the hint |
| `execute/conform-NN.md` | `bdk:conformer` | the lead (commits only on `PASS`), the implementer's retry | the gate before a part's commit | the part is conformed again |
| `execute/wave-N.md` | `bdk:implementer` repairing a red wave check | the lead (commits the repair only on `Status: done`), `/bdk:execute` (a wave blocker) | what two parts broke together and how it was repaired | the lead runs the wave check again on the next `/bdk:execute` |
| `execute/result.md` | the execute lead | `/bdk:execute`, `/bdk:debug` | the stage's outcome and its blockers | `/bdk:execute` resumes from `state.json` |
| `checks/<id>.json`, `checks/<id>/` | `bdk check prepare` (`checks/<id>/plan.json`), the agent's run of each line (`checks/<id>/<kind>-<tool>.txt`), `bdk check record` (`checks/<id>.json`) | implementers (the output of a red check), `/bdk:plan-fixes`, the round summary | the record of every test, lint and build run, with its check point, the revision it compared against, and its output | nothing reads it to decide |
| `review/round-N/e2e/` (`e2e/` when run alone): `<process>--<path>.md`, screenshots and video, `verdict.md` | `bdk:e2e-tester` | the review round, `/bdk:spec-conformance`, `/bdk:close` (the verdict goes into the PR body) | the evidence of each path on the running product; absent in a later round that carried the last verdict over because its fixes changed only test files | spec conformance has no E2E evidence |
| `review/round-N/groups.json` | `bdk git groups` | the round's reviewers and its E2E decision (`testsOnly`), and the next round, which reviews only the commits after this round's head (ADR-0014) | the reviewed range, its test files and its groups; the base branch is always given by the caller, never guessed | the next round falls back to the whole branch from the merge base: it reviews more, never less |
| `review/round-N/spec-conformance.md` | `bdk:verifier` in the round (`/bdk:spec-conformance --round`) | `round.md`, you | the spec check of the round; its problems are also findings in the round's log | the round's spec check runs again with the round |
| `review/round-N/findings.jsonl` | reviewers, spec check, E2E, red checks, judge, triage (append only) | `bdk run status`, `/bdk:auto-review`, `/bdk:plan-fixes` | the [findings](./findings.md), their levels and decisions | the round has no findings |
| `review/round-N/review.md` | `bdk findings report` | `bdk run status`, `/bdk:auto-review` | marks the round finished | the round counts as unfinished and runs again |
| `review/round-N/fixes/` | `/bdk:plan-fixes`, then the execute lead | `/bdk:auto-review`, the next round's grouping | the fix parts and their build | the fixes are planned again |
| `review/result.md` | `/bdk:auto-review` only | `/bdk:close` (the review's decisions taken without the user, and deferred findings, in the PR), `/bdk:debug` | the review's outcome | the pull request body and the final report lose the review's decisions, and the body its deferred findings |
| `review/summary.html` | `bdk report html --stage review` (`/bdk:show-summary`) | you, in a browser | the review as one page: the counts of the last round, the checks, spec conformance and E2E verdicts, whether the Change is ready to close and what stops it, the findings still open, deferred or accepted, one row per round and every finding by level and decision ([ADR-0044](../../adr/0044-summary-page-rendered-by-the-cli.md)) | rendered again from the run files each time it is shown |
| `close/spec-conformance.md` | `bdk:verifier` (replaced per pass) | `bdk run status`, `/bdk:close` | the check that the issue's spec matches the product before the pull request | the check runs again |
| `close/pr-body.md`, `close/comment.md` | `/bdk:close` | `gh pr create`, `bdk tracker sync` (the closing comment on the issue) | the pull request body and the issue's closing summary | written again by the next `/bdk:close` |
| `close/pr.md` | `/bdk:close`, last | `bdk run status` (the Change is done) | the pull request's URL, base and branch | the Change is not done; `/bdk:close` finds the open PR again |
| `diagnostics.md` | `bdk:analyst` (replaced per run of `/bdk:diagnose-run`) | you | where the run's time and cost went, and its waste, each cited | nothing reads it; run `/bdk:diagnose-run` again |

Once a Change's pull request is merged, nothing reads its directory any more: keep it as the record of why, or delete it.

## How a report reads

Every agent report starts with what decides. A verifier report (`verify-N.md`, `spec-conformance.md`) and a publication record (`design/published.md`, `plan/published.md`) start with a YAML frontmatter that `bdk run status` reads and checks against its schema: `verdict: pass` or `verdict: fail`, and for a record the comment that holds what was published. A file it reads whose frontmatter is missing, is not YAML, or holds a wrong value or an unknown key stops `bdk run status` with `env/invalid-run-state` naming the file, so a reworded skill cannot be read as a silent fail. Every other report starts with one line that decides: `Status: done` or `Status: blocker` for an author (`execute/part-NN.md`, `execute/wave-N.md`), `Verdict: PASS` or `Verdict: FAIL` for the conformer (`execute/conform-NN.md`), and for the E2E tester (`e2e/verdict.md`) also `Verdict: SKIPPED` or `Verdict: BLOCKED`, which only skills read. Callers decide on that alone, so one rule resumes every stage: a missing report means the step has not run, and what it starts with says whether the next step may start. Fixed sections follow it.

A verifier report (`/bdk:verify-design`, `/bdk:spec-conformance`, and the plan's pass report from `/bdk:judge-plan`, which adds `## Rejected` for the remarks it found wrong):

```markdown
---
verdict: fail
closed: [M2]
input:
  issue.md: 3b18e512dba79e4c
---

## Must address
- M1 issue.md "D2": the export streams nothing on an empty query.
  Evidence: src/users/repo.ts:42

## Should consider
- S1 ...

## Checked
- Every acceptance scenario has an answer in the key decisions.
```

- `Checked` names what holds, so the verdict's coverage is visible.
- `verdict: fail` if and only if `Must address` holds an item; every such item has an `Evidence:` line (a file and line, an acceptance scenario, or a command and its output).
- `input` is what `bdk run inputs` printed before the check: the files the report judged, each with a hash ([below](#input-hashes-and-stale-files)). `/bdk:spec-conformance` keeps its own `Spec read:` line instead.
- IDs (`M1`, `S1`) stay stable across passes over the same artifact: a later report keeps the ID of each problem still open, numbers a new one on, and lists the fixed ones in `closed` (from the second report on).

### Publication records

A stage that verified its result publishes it to the issue with `bdk tracker sync --publish design|plan`, and the command writes the publication record, only its frontmatter ([ADR-0041](../../adr/0041-design-and-plan-as-tracker-comments.md)):

```markdown
---
comment: https://github.com/acme/ledger/issues/42#issuecomment-1
scope_log: SL-2
input:
  issue.md: 3b18e512dba79e4c
---
```

`comment` names the `BDK design` or `BDK plan` comment; a sub-issue with `design: none` has `parent: <change>` instead, since its parent's design settles it. `design/published.md` adds `scope_log`, the last scope-log entry published with the design (`none` without one). `input` is what was published: an edit after the publication makes the record stale, and the stage verifies and publishes again. A current record stands for its stage without a verifier report, so a run rebuilt from the tracker does not verify again what was published. Nobody asks you to approve it: starting the next stage is your approval.

`bdk tracker fetch` writes the records too, when it rebuilds the run from the comments: `issue.md` from `BDK design`, `checklist.md` and the plan parts from `BDK plan`, wherever the run files lack or differ from them. The tracker wins; each replaced file is kept under `R/replaced/`, and the reports judged against it turn stale. It prints one line per comment: `BDK design comment: rebuilt`, `current`, `none` or `unreadable: <why>` (which changes nothing), the same for `BDK plan comment:`, and `replaced, kept as: <path>` per kept file.

## Input hashes and stale files

A stage checks only the contract of its input, never which path made it, so you may edit `issue.md` or a plan part with any tool, and run a stage or a block on its own ([ADR-0031](../../adr/0031-stages-check-input-contracts-and-stale-by-input-hash.md)). What keeps an edit from reaching execute unverified is the `input` each verifier report and publication record records: `bdk run inputs <change> --for design|plan` prints it, each input file with the first 16 hex digits of the SHA-256 of its text, and the writer copies it into its frontmatter.

| File | Its input (`--for`) |
|---|---|
| `design/verify-N.md`, `design/published.md` | `design`: `issue.md`, and `design/split.json` with each `design/sub-<key>.md` of a proposed split |
| `plan/verify-N.md`, `plan/published.md` | `plan`: `issue.md`, every `plan/parts/NN.md`, and `checklist.md` hashed by its items (id, kind, check) without their status and evidence, so the conformer filling them leaves the plan current |

- **Stale.** `bdk run status` hashes the same files again. A file whose input no longer matches (a file changed, gone or new) is stale and counts as missing; its `stale` list names it with the first difference (`design/verify-2.md (issue.md changed)`).
- **Cascade.** A stale file makes every file after it stale: the design report, then `design/published.md`, then the plan report and `plan/published.md`. A changed `issue.md` puts a planned Change back to design verification; a changed part only back to plan verification.
- **Nothing is deleted.** Running the stage again writes a new, current file: `/bdk:design` and `/bdk:plan` run their verifier first on a stale report, and their drafter only when it fails. A new passing report is published again, and the comment edited in place.
- **After a committed part.** When a design or plan file is stale and `state.json` holds a `done` part, the stage is the one of the stale file with the step `stale-after-execute`: revert the branch or start a new Change, since BDK does not plan again on top of built parts. `/bdk:design` and `/bdk:plan` stop on it.
- **During the review.** Once a review round exists, a fix part may correct a scenario in `issue.md`, and the round's spec check judges it; from then on nothing before the review is checked for staleness.
- **Files without an input.** A report or record written before input hashes, or by hand without `input`, counts as current, as it did before.

`bdk run status <change>` reads one Change: its stage, its stale files and its parts. Without an argument it takes the only Change under `.bdk/runs/`, as the stages do.

An implementer report has `## Acceptance tests` (each scenario, its test, red seen, green seen), `## Changed files`, `## Checks`, `## Decisions taken without the user`, and with `Status: blocker` a `## Blocker` (kind, evidence, proposal). A conformer report has `## Fixed`, `## Left` and `## Checks`.

## Design and plan

```mermaid
flowchart TB
  PR["/bdk:intake<br/>from /bdk:design or /bdk:plan"] --> P[("R/issue.md: Proposal,<br/>R/scope-log.md,<br/>R/source/issue.md")]
  P --> EX["/bdk:explore,<br/>/bdk:explore-prior-art,<br/>/bdk:recon"]
  EX --> EM[("R/explore/design-code.md,<br/>design-prior-art.md,<br/>design-recon.md,<br/>design-product.md,<br/>design-ui.md")]
  EM -.->|"design-ui.md"| DU["/bdk:design-ui"]
  DU --> UX[("R/issue.md: user experience,<br/>R/design/ui/*.html")]
  UX --> DD
  EM --> DD["/bdk:design-architecture"]
  DD -.->|"Needs explore"| FU[("R/explore/<br/>followup-NN.md")]
  FU -.-> DD
  DD --> SD[("R/issue.md: scenarios,<br/>key decisions;<br/>a split: R/design/split.json")]
  SD --> VD["/bdk:verify-design"]
  VD --> VR[("R/design/verify-N.md")]
  VR -->|"FAIL: Must address"| DD
  VR -->|"PASS"| DG["/bdk:design publishes;<br/>R/design/intent.html<br/>if the scope changed"]
  DG -->|"tracker create (an intent),<br/>sync --publish design"| IS[("the issue:<br/>BDK design comment")]
  DG --> GM[("R/design/published.md<br/>scope_log: SL-n")]
  DG -.->|"split: bdk tracker split"| SUB[("sub-issues, each<br/>a run directory")]
  GM -->|"you start /bdk:plan"| PD["/bdk:plan-draft"]
  PD --> PP[("R/plan/parts/NN.md")]
  PP --> VP["/bdk:verify-plan<br/>per share"]
  VP --> VS[("R/plan/verify-N/*.md")]
  VS --> JP["/bdk:judge-plan"]
  JP --> PV[("R/plan/verify-N.md")]
  PV -->|"FAIL: Must address"| PD
  PV -->|"PASS: bdk tracker sync<br/>--publish plan"| IP[("the issue:<br/>BDK plan comment")]
  PV --> PM[("R/plan/published.md")]
```

Cylinders are files, boxes are the blocks that write or read them. `bdk run status` reads the last `verify-N.md` of both loops and the two publication records. A passing design is published, never put to an approval question: `/bdk:design` creates the issue of an intent, publishes `issue.md` as the `BDK design` comment with `bdk tracker sync`, which writes `design/published.md` only after the comment is written, so a failed publication leaves the design unpublished; then it creates the sub-issues of a split and accepts the proposed ADRs. A passing plan is published the same way as the `BDK plan` comment, with the `BDK design` comment when it does not hold `issue.md` yet. Each sub-issue with `design: none` gets its own run directory `.bdk/runs/<change>-<key>/`, fetched, with a `design/published.md` naming `parent: <change>`, so it starts at the plan. `source/issue.md` and `scope-log.md` are also read by `/bdk:verify-plan`, `/bdk:review-integration` and `/bdk:spec-conformance`, which check every AC against them. `design/intent.html` is written only when the log holds a change since intake other than an AC grilled because the issue stated none. A Change planned without a design goes from intake straight to `/bdk:plan-draft`, which follows `### Binding for the plan`.

## Execute

```mermaid
sequenceDiagram
  participant L as execute lead
  participant I as implementer
  participant F as conformer
  participant R as files in R
  L->>R: read plan/parts, state.json
  loop each wave N, until a part<br/>or a wave is blocked
    L->>R: write state.json<br/>(wave N base)
    Note over L,R: each part of the wave in turn,<br/>in the main checkout
    L->>R: write state.json (attempts)
    L->>I: part NN
    I->>R: checks/NN-red.json, checks/NN.json
    I->>R: execute/part-NN.md
    L->>F: part NN
    F->>R: read execute/part-NN.md
    F->>R: checks/conform-NN.json
    F->>R: checklist.md (part NN's<br/>status and evidence)
    F->>R: execute/conform-NN.md
    L->>R: read part-NN.md, conform-NN.md
    L->>L: commit the part
    L->>R: write state.json<br/>(part done or blocked)
    opt every part of the wave done
      L->>R: bdk check prepare wave-N, each line,<br/>bdk check record: checks/wave-N.json
      opt red wave check
        L->>I: /bdk:repair-wave N
        I->>R: execute/wave-N.md
        L->>L: commit the repair
      end
      L->>R: write state.json<br/>(wave done or blocked)
    end
  end
  L->>R: write execute/result.md
  Note over L,R: bdk run status reads state.json
```

## The rules checklist

`checklist.md` turns the rules, the plan's promises and the planner's own worries into items checked after each part is built, each answered with evidence, so a rule is checked once per part instead of hoped for ([ADR-0039](../../adr/0039-rules-checklist-in-the-run-state.md)). One `## Part NN` section per plan part, each one table:

```markdown
## Part 01

| Item | Kind | Check | Status | Evidence |
|---|---|---|---|---|
| 01.BDK-CQ-1 | rule | Naming: Descriptive identifiers; no abbreviations unless idiomatic for the language. | ok | src/export.ts:3-20: every identifier spelled out |
| 01.KD-1 | plan | Key decision D1 holds: the export reuses toCsv | violation | src/export.ts:12 builds the rows by hand; left, changes the output |
| 01.OWN-1 | own | The header is written once also for an empty ledger | n/a | the part writes no ledger code |
```

| Kind | Written by `/bdk:plan-draft` from |
|---|---|
| `rule` | `bdk rules checklist --stage execute --part NN --files ...`: one row per rule that binds the part's files, its check the rule's lead and first sentence |
| `plan` | the plan: each key decision the part carries out, each task `Interface`, the code the part follows as its pattern |
| `own` | the planner: what can go wrong in this part that nothing else covers |

An item's id starts with its part (`01.`). Its status is `open` until the conformer of the part answers it: `ok`, `violation` (broken and left, also in the conform report's `Left`) or `n/a`, each with its evidence. Then:

1. **Review.** The group reviewer of the part checks every item again from the code. An `ok` or `n/a` item the code breaks, every `violation` and every item still `open` becomes a finding that names it (`bdk findings add --item 01.KD-1`).
2. **Judge.** The judge levels such a finding by what its item checks: a `rule` item as a rule violation, `should-fix` at most; a `plan` or `own` item by the product's behaviour. An item the code keeps after all is `not-a-problem`.
3. **Triage** decides the rest. A `fix` goes into a fix part, whose conformer answers the item again.
4. **Close.** `bdk run checklist <change> --closed` lists every item that is `open` or `violation` and has no decision: no finding naming it that the judge levelled `not-a-problem` or triage decided `accept` or `defer`. `/bdk:close` stops before anything is pushed while it lists one, and puts the count and the decided items into the pull request body.

`bdk run checklist <change>` without `--closed` checks only the format: five cells per row, ids with their part prefix, a section per plan part and no section without one. A Change planned before the checklist, or a bug fix of `/bdk:debug`, has none; close goes on and says so.

## Review: the findings event log

`round-N/findings.jsonl` is an append-only event log. Every writer appends through `bdk findings`, so parallel reviewers never rewrite each other's lines; `bdk findings list` folds it into the current view.

```mermaid
flowchart TB
  W["/bdk:review-group x N: add<br/>/bdk:spec-conformance --round: add<br/>/bdk:review-integration: add<br/>/bdk:comment-audit: add<br/>/bdk:e2e-check: add<br/>bdk check record --round: red checks<br/>/bdk:judge: level<br/>/bdk:triage: decide"]
  W -->|"append"| F[("round-N/<br/>findings.jsonl")]
  F -->|"report"| REP[("round-N/<br/>review.md")]
  F -->|"list --decision fix"| PF["/bdk:plan-fixes"]
  F -.->|"fold"| ST["bdk run status"]
```

`/bdk:plan-fixes` writes `round-N/fixes/parts/NN.md` and `fixes/index.md`; the execute lead builds those parts (`fixes/state.json`, `fixes/result.md`), and `bdk git groups` of round N+1 groups the review by the same fix parts.

`/bdk:auto-review` sums up every round in `R/review/result.md`; `/bdk:close` copies its decisions taken without the user into the pull request body, and its `## Deferred` findings into the body's `Deferred` part.

## Close

```mermaid
sequenceDiagram
  participant CL as /bdk:close
  participant V as verifier
  participant FS as files
  participant G as git, GitHub
  CL->>FS: bdk run checklist --closed<br/>(stops on an item without a decision)
  CL->>G: commit what is left
  CL->>V: /bdk:spec-conformance
  V->>FS: read issue.md, diff,<br/>the latest e2e/verdict.md
  V->>FS: write close/<br/>spec-conformance.md
  V-->>CL: verdict
  CL->>G: push
  CL->>FS: read issue.md, scope-log.md,<br/>review/result.md
  CL->>FS: write close/pr-body.md
  CL->>G: gh pr create
  CL->>FS: write close/comment.md
  CL->>G: bdk tracker sync --publish review<br/>--comment-file close/comment.md<br/>--state closed
  CL->>FS: write close/pr.md (last)
  Note over CL,G: bdk run status: done
```

## How `bdk run status` derives the stage

`bdk run status <change>` tells you, or a stage, where a Change stands; `/bdk:design` and `/bdk:plan` read its stale files from it. The rows are checked in order and the first match wins (`src/run/domain/status.ts`). A Change without a design (no `## Acceptance scenarios`, no `## Key decisions` and no design report) skips the design rows and goes straight to the plan rows when its issue holds an acceptance criterion (an `AC-<n>` under `### Acceptance` that is not struck); without one it is at stage `design`, row 2, `issue.md has no acceptance criteria (AC-<n>)` ([ADR-0038](../../adr/0038-design-or-straight-to-the-plan.md), [ADR-0040](../../adr/0040-one-intake-two-entry-points.md)). The first stage is `intake`, row 1: `no issue.md` or `issue.md has no ## Proposal`. A [stale](#input-hashes-and-stale-files) report or publication record counts as missing, and a current record stands for its stage without a report; before the rows, a stale file with a committed part gives the step `stale-after-execute`.

```mermaid
flowchart TB
  R1{{"issue.md with<br/>## Proposal?"}}
  R1 -->|"yes"| RD{{"a design started: scenarios,<br/>key decisions or report?"}}
  RD -->|"yes"| R2{{"design/published.md<br/>not stale?"}}
  RD -->|"no"| RA{{"an AC-n<br/>not struck?"}}
  RA -->|"yes: no design"| R3
  RA -->|"no"| S2
  R2 -->|"yes"| RS{{"design/split.json?"}}
  RS -->|"no"| R3{{"plan/published.md<br/>not stale?"}}
  R3 -->|"yes"| R4{{"every part and<br/>every wave done<br/>in state.json?"}}
  R4 -->|"yes"| R5{{"review round with report,<br/>no undecided blocker,<br/>no fix decision<br/>in the last round?"}}
  R5 -->|"yes"| R6{{"/bdk:spec-conformance<br/>PASS and close/pr.md?"}}
  R6 -->|"yes"| S7["done:<br/>PR opened"]
  RS -->|"yes"| S8["done:<br/>split into sub-issues"]
  R1 -->|"no"| S1["intake"]
  R2 -->|"no"| S2["design<br/>AC, sections, verify<br/>or not published"]
  R3 -->|"no"| S3["plan<br/>parts, verify<br/>or not published"]
  R4 -->|"no"| S4["execute"]
  R5 -->|"no"| S5["auto-review<br/>first-round, repeat-round,<br/>triage or fix"]
  R6 -->|"no"| S6["close<br/>/bdk:spec-conformance<br/>or pr"]
  S1 ~~~ S2 ~~~ S3 ~~~ S4 ~~~ S5 ~~~ S6
```

## Recover from a stop

| Situation | What to do |
|---|---|
| A stage stopped for your decision, or after a break | Run the same command again (`/bdk:design <change>`, `/bdk:execute <change>`, ...): it starts at the first missing file. `bdk run status <change>` names the stage to run. |
| A part is blocked | Read `## Blockers` in `execute/result.md` and the part's `execute/part-NN.md`. Fix the cause (a plan defect: `/bdk:plan <change>`; a missing tool: install it), then run `/bdk:execute <change>`: each part gets a fresh attempt budget per run. |
| You changed `issue.md` by hand or with another tool after it was verified or published | Run `/bdk:design <change>`: the report and `design/published.md` are stale, so the verifier checks the edit, and the design is published again. A plan part you edited: `/bdk:plan <change>` verifies it again and publishes it. |
| You want to change a published design | Run `/bdk:design <change> <revision request>`, then `/bdk:design <change>` to verify and publish it. |
| Someone edited a `BDK design` or `BDK plan` comment on the tracker | The next publication stops with `env/comment-changed`, and the stage runs `bdk tracker fetch`: the run is rebuilt from the comment, your version kept under `R/replaced/`. Run the stage again to verify the tracker's version. |
| You lost the run directory, or continue on another machine | Run `/bdk:plan #<n>` or `/bdk:design #<n>`: intake fetches the issue and rebuilds `issue.md`, `checklist.md` and the plan parts from the comments, with their publication records, so the Change resumes after its last publication. |
| `bdk run status` names `stale-after-execute` | The design or plan changed after a part was committed. Revert the branch to its base and run the stage `bdk run status` names, or keep the branch and start a new Change for the edit. |
| You want a review round again from scratch | Delete `review/round-N/review.md` of the last round, or the whole round directory, and run `/bdk:auto-review <change>`. |
| A part blocked in the main checkout left uncommitted files | Leave them: the next `/bdk:execute` continues the part from them, as long as every changed path is one of that part's `files`. |

Let the stage write `published.md` (for a tracker other than GitHub it writes the record itself, after publishing as `tracker.instructions` say): the record says a comment holds that input, and one written by hand with no comment behind it skips a stage that never reached the tracker.

## Sources

- `plugins/bdk/skills/*/SKILL.md` (the files each skill names)
- `plugins/bdk/src/run/` (`bdk run status`, `bdk run inputs`, `bdk run checklist`), `plugins/bdk/src/findings/` (`bdk findings`)
