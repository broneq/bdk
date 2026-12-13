# From an idea to a pull request - one Change, stage by stage

A piece of work in BDK is a Change: one issue in your tracker, whose body is its spec ([tracker specs](/bdk/concepts/tracker-specs)): its goal and acceptance criteria (`## Proposal`), what the product does afterwards (`## Acceptance scenarios`) and how (`## Key decisions`). Its local copy, the plan parts that say in which parts it is built, and its run state live under the git-ignored `.bdk/runs/<change>/`. This page takes one Change through every stage. Each stage ends with a short report that names the next command.

The example adds a CSV export to a web app.

## Start

A Change starts from an issue or an intent, at one of two commands. You pick by how well the issue is described:

```text
/bdk:plan #42                                              an issue that states its acceptance criteria
/bdk:design #42                                            a vague issue
/bdk:design "users can export the order list as CSV"       an idea with no issue yet
```

An issue URL works in place of `#42`. Both commands first run `/bdk:intake` on the cheap `bdk:intake` agent (`models.intake`, `haiku` by default). It names the Change, saves the issue (with its comments) or your words unchanged in `.bdk/runs/<change>/source/issue.md`, and writes the `## Proposal` of `.bdk/runs/<change>/issue.md`: the issue's goal quoted under `### Intent`, each item of its acceptance criteria section or checklist word for word as `AC-1`, `AC-2`, ... under `### Acceptance` (or `None.`), and its implementation notes and inputs word for word under `### Binding for the plan` (or `None.`). Intake copies: it rewrites, merges, narrows and adds nothing, asks you nothing and writes nothing to the tracker. A comment that changes a criterion is named in its reply, not applied; edit the issue, or settle it in the design.

The criteria are what every later check holds the work to, so only you change one: no setting does. Under `policy.questions: decide-and-record` the design never decides a missing criterion: it records it as an open entry `By: needs-user` and stops; `/bdk:design <change>` in a session that can ask settles it.

This page follows the idea: `/bdk:design "users can export the order list as CSV"` opens the Change `add-csv-export` and goes on with the design. `/bdk:plan #42` skips the design; see **No design** below.

## Design

```text
/bdk:design "users can export the order list as CSV"
/bdk:design add-csv-export                                 the same Change, later
```

Three blocks run in turn: `/bdk:explore` maps the code the Change touches (beside it, in parallel, `/bdk:explore-prior-art` finds the features of your repository that already do something similar and the functions, modules and dependencies the Change can reuse, so the design picks its base in a key decision instead of building a second solution, `/bdk:explore-product` records how your product behaves today where the Change changes it, when `tools.e2e` has an item, `/bdk:explore-ui` maps the screens a UI Change touches, and `/bdk:recon` checks in the code each acceptance criterion with a condition on it, "if the seed helper can ..."), for a Change that touches the UI `/bdk:design-ui` writes the `## User experience` of `issue.md` first (each changed flow, the loading, empty, error and success states of each screen, the accessibility of new controls, HTML mockups for a layout prose leaves open, asked in its own rounds of `U<n>` questions before any architecture question; `policy.design.ux` turns it `on` or `off`), `/bdk:design-architecture` writes the `## Acceptance scenarios` and `## Key decisions` of `issue.md` (when the issue states no acceptance criteria, or only vague ones, its first questions settle them, each with a recommended criterion a test can compare, and each one you confirm goes into `.bdk/runs/<change>/scope-log.md`; then it grills you in the conversation: each message asks every question whose prerequisites you have answered, with its recommended answer, also the assumptions it took from the code with their `file:line`, until nothing is left silently assumed; reply "yes" to take every recommendation, answer by number, or say "page" to answer on a Lavish page), and `/bdk:verify-design` checks them against the proposal and the code on the `bdk:verifier` agent. A failing check sends the draft back, at most `policy.budgets.verifier` times (3).

To shape a draft, before or after it is published, add what you want changed:

```text
/bdk:design add-csv-export quote every label, not only those with a comma
```

A call with such a revision request runs only `/bdk:design-architecture` and tells you what it changed; no check runs, so revising costs no verifier pass. Revise as often as you like, then run `/bdk:design add-csv-export` alone: that call checks the revised design once and publishes it.

Once the check passes, BDK **publishes the design** on the issue as one comment, `BDK design`, holding `issue.md`; a later publication edits that comment in place. The issue's body stays as you wrote it. A Change started from an idea gets its issue created now, its body the intent and the acceptance criteria. BDK asks you nothing: read the design in the comment or in `issue.md`, then start `/bdk:plan add-csv-export`, which is your approval, or revise it with `/bdk:design add-csv-export <what to change>`. `/bdk:show-summary add-csv-export design` shows it as one page, `.bdk/runs/add-csv-export/design/summary.html`: first the counts, whether the design is ready to plan (verified, published, nothing waiting for you), the intent, the decisions taken without you, the scope changes, the risks and the verifier's remarks; below the acceptance criteria, every key decision, the living documentation, the split and the scenarios, collapsed. When a criterion or the intent changed since the last publication (criteria settled because the issue stated none do not count), BDK also opens the **intent page** `.bdk/runs/<change>/design/intent.html` in your browser: the intent with every changed word struck, a card per change with why and the options weighed, every criterion before and after, and the flow before and after. A change too large for one pull request may come with a split into sub-issues; they are created when the design is published, and each becomes a Change of its own, `<change>-<key>`, that starts at the plan (`/bdk:plan add-csv-export-<key>`) and gets its own pull request ([sub-issues](/bdk/concepts/tracker-specs#sub-issues)). If someone edits the `BDK design` comment on the tracker, the tracker wins: the next fetch rebuilds `issue.md` from it and keeps your version under `.bdk/runs/<change>/replaced/`.

**No design.** An issue that states its acceptance criteria, such as "a missing amount counts as 0", needs no design: start it with `/bdk:plan #42`. The plan then works from the criteria as the issue states them, asking you nothing: each part owns some of them (`- AC-2: ...`), follows `### Binding for the plan`, and gives the exact input and result of each criterion's test; the plan's verifier checks each criterion against the issue word for word, since no design verifier did. Running `/bdk:execute` approves the plan. When the issue states no criteria, or the plan finds a decision open after all, it stops and names `/bdk:design <change>`.

## Plan

```text
/bdk:plan add-csv-export
```

After a design, plan the Change by its name; `/bdk:plan #42` opens and plans an issue in one step.

`/bdk:plan-draft` cuts the work into parts, `plan/parts/01.md`, `02.md`, ..., each small enough for one agent, with the files it touches, the acceptance scenarios it makes true and its tasks. `/bdk:verify-plan` checks the plan in shares, verifiers in parallel, and `/bdk:judge-plan` keeps only the remarks that block; `bdk plan check` checks part sizes and dependencies, and computes the waves. Once the check passes, BDK publishes the plan on the issue as a second comment, `BDK plan` (the overview with its TL;DR and risks, the checklist and every part), and with it the `BDK design` comment when the issue has none yet; it asks nothing, and starting `/bdk:execute` approves it. The plan also stays in `.bdk/runs/add-csv-export/plan/parts/` for you to read: [how a plan is cut](/bdk/concepts/stages#how-a-plan-is-cut) explains parts, waves and `depends-on`, the order execute builds them in, what to look for in a part file, and what each problem of `bdk plan check` means.

To decide whether to build it, run `/bdk:show-summary add-csv-export`: it renders the plan as one page, `.bdk/runs/add-csv-export/plan/summary.html`, and opens it in your browser. Its first screen holds the counts, whether the plan is ready (verified, published, every scenario owned by one part), the TL;DR, the risks and choices and the remarks left open; below follow the files the plan creates, changes or deletes, coloured by part, the reference patterns, the waves, a coverage heatmap of the scenarios (or acceptance criteria) by part, and every part and the checklist, collapsed. The page has no script and loads nothing, so it opens offline and can be sent as it is; to comment on it, open it with Lavish. The design and the review have a page too (`/bdk:show-summary add-csv-export design`, `... review`).

**Put the Change on its own branch now**: the build starts only from a clean tree, and the Change's commits never go to your base branch. The spec and the plan are under the git-ignored `.bdk/runs/`, so there is nothing of them to commit; commit what the design left in the tree (an ADR, a doc) with `/bdk:commit`.

```text
git switch -c add-csv-export
```

When you skip the branch, `/bdk:execute` creates one named after the Change.

## Execute

```text
/bdk:execute add-csv-export
```

One lead agent builds the plan in your checkout, one part at a time, in plan order (wave by wave), each written test-first by `bdk:implementer` and then checked against its scenarios by `bdk:conformer`, which also answers each item of the part in the plan's rules checklist (`.bdk/runs/add-csv-export/checklist.md`) with its evidence. Your test, lint and build commands run inside each part: the implementer sees the new acceptance tests fail before writing the code and every check pass after it, on the part's files, and the conformer runs them again after its fixes. The lead commits each part on the Change's branch before the next starts, and after each wave runs the wave check on everything the wave changed; `/bdk:repair-wave` repairs a red one. The slow suites wait for `/bdk:auto-review` ([where execute runs your checks](/bdk/concepts/orchestrators#where-execute-runs-your-checks)). By default the lead runs in the background and Claude tells you when it is done; `.bdk/runs/add-csv-export/execute/result.md` holds the result.

`/bdk:execute` builds every part of the plan and takes no part id. To build one part alone, run `/bdk:implement-part add-csv-export 01`: it writes the part test-first and runs its checks, but does not commit it or run `/bdk:conform-part`; `/bdk:execute` asked for one part names that command and builds nothing.

A part that still fails after `policy.budgets.part-attempts` runs (3, the last one on `policy.escalation.model` and `policy.escalation.effort`) is reported as blocked, with the evidence. Fix the cause, then let BDK retry.

## Review

```text
/bdk:auto-review add-csv-export
```

A review round runs in parallel:

- reviewers read the diff, group by group, and an integration reviewer reads it as a whole;
- a verifier checks that the issue describes what the product does, the same check close runs (`/bdk:spec-conformance`), so a gap between the spec and the product is fixed in the review instead of stopping the close, and a close after a passing round with nothing changed since does not repeat it;
- your test, lint and build commands run;
- the [E2E check](/bdk/concepts/e2e) starts your product and uses every user process the proposal adds or changes as a user would: the main path, its variants and at least one path that tries to break it.

A judge sets a level on each [finding](/bdk/concepts/findings) (`blocker`, `should-fix`, `nice-to-have`, `not-a-problem`), and then you **triage**: for each finding, fix, accept or defer it (optionally with a GitHub issue). BDK shows a page with every finding and its recommended decision preselected, or asks in the terminal. With `policy.gates.review: auto` the recommendations are taken without asking.

Findings marked `fix` become fix parts, built like any other part; the next round reviews only those fixes. The review ends when a round leaves nothing to fix, or after `policy.budgets.review-rounds` rounds (3). The summary is in `.bdk/runs/add-csv-export/review/result.md`. To decide whether to close, run `/bdk:show-summary add-csv-export review`: it renders `.bdk/runs/add-csv-export/review/summary.html`, whose first screen holds the counts of the last round, the checks, the spec conformance and E2E verdicts, whether the Change is ready to close and what stops it, the findings still open, the deferred ones and the decisions taken without you; below follow one row per round and every finding of every round with its level and decision.

## Close

```text
/bdk:close add-csv-export
```

BDK first checks that no item of the rules checklist is left open or violated without a review decision, then commits what is left, checks that the product matches the spec in the issue (`/bdk:spec-conformance`), pushes the branch, opens a pull request into the base branch (`--base <branch>` to choose it), and closes the issue with a comment naming the pull request. If the spec and the product disagree, it stops before the push and says where.

You review and merge the pull request.

## One stage at a time

You start every stage. Each one ends with a short report that names the next command; read what it produced, then run that command, or ask for changes first. How much a stage decides on its own depends on [gates and budgets](/bdk/concepts/gates-and-budgets): with the defaults it stops at every triage. A Change split by its design continues as one Change per sub-issue, each started by you in the order of its blockers; a sub-issue the design marked `full` gets a design of its own before its plan. A question about the acceptance criteria that only you may answer stops the stage; answer it with `/bdk:design <change>`.

## When something stops

Every stage writes its progress to files and starts at its first missing file. After a break, a stop for your decision or a crash, run the same command again: it continues. `bdk run status <change>` (ask Claude to run it) shows the open stage of a Change and why it is open; `/bdk:<stage> <change>` continues it. The files of each stage are listed in [run state](/bdk/concepts/run-state).

## Other entry points

- **A bug:** `/bdk:debug "<what is broken>"` or `/bdk:debug #57`. BDK reproduces the bug on the running product, writes a one-part fix Change, tells you what it will fix and publishes it on the issue without asking, then builds and reviews it. Close it with `/bdk:close`. A reported symptom (an error, a crash, wrong output) goes here even when the fix turns out to be one line: the fix comes with a test that reproduced the bug. A related defect found on the way (another bug, or data the bug already wrote) is named in the diagnosis and the result, not fixed: it gets its own `/bdk:debug`, `/bdk:plan` or `/bdk:design`.
- **Any pull request:** `/bdk:pr-review 123` reviews an open pull request, BDK's or anyone's, with the same group and integration reviewers and the same judge, and posts one GitHub review after you agree. Several at once: `/bdk:pr-review 7 8` reviews them in parallel and asks you once for all. After the author answered: `/bdk:pr-review --verify 7` checks each `blocker` and `should-fix` finding of your previous review at the new head, reviews the commits pushed since that review, resolves the threads of the fixed findings and posts what is left and what is new.
- **One block alone:** every block is a skill you can run by itself, for example `/bdk:e2e-check add-csv-export` to use the product as the Change's proposal says, or `/bdk:adr` to record a decision. The [skills reference](/bdk/reference/skills) lists them all.
