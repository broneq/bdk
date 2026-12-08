# From an idea to a pull request - one Change, stage by stage

A piece of work in BDK is a Change: one issue in your tracker, whose body is its spec ([tracker specs](/bdk/concepts/tracker-specs)): why and what (`## Proposal`), what the product does afterwards (`## Acceptance scenarios`) and how (`## Key decisions`). Its local copy, the plan parts that say in which parts it is built, and its run state live under the git-ignored `.bdk/runs/<change>/`. This page takes one Change through every stage. Each stage ends with a short report that names the next command.

The example adds a CSV export to a web app.

## Propose

```text
/bdk:propose "users can export the order list as CSV"
```

You can also start from a GitHub issue: `/bdk:propose #42` or its URL. BDK opens the Change, saves the issue (with its comments) or your words unchanged in `.bdk/runs/<change>/source/issue.md`, and writes the `## Proposal` of the issue body in `.bdk/runs/<change>/issue.md`: why, the intent quoted from the source, every acceptance point as a numbered criterion (`AC-1`, `AC-2`, ...), what changes, what is out of scope and what it touches. From your words it creates the issue with that proposal as its body; an existing issue gets the proposal at the design gate. A criterion with a condition on the code ("if the seed helper can ...") is checked in the code first, by `/bdk:recon` on `bdk:explorer`. Then it asks you every scope question in one round: two readings that change the scope, a condition that does not hold, and every criterion it would drop or narrow. Each answer goes into `.bdk/runs/<change>/scope-log.md`.

The criteria are what every later check holds the work to, so only you change one: no setting does. Under `policy.questions: decide-and-record` such a question waits for you as an entry `By: needs-user`; `/bdk:design <change>` asks it first.

Read `issue.md`. If it is wrong, say what to change, or edit it yourself.

## Design

```text
/bdk:design add-csv-export
```

Three blocks run in turn: `/bdk:explore` maps the code the Change touches (beside it, in parallel, `/bdk:explore-product` records how your product behaves today where the Change changes it, when `tools.e2e` has an item, and `/bdk:explore-ui` maps the screens a UI Change touches), for a Change that touches the UI `/bdk:design-ui` writes the `## User experience` of `issue.md` first (each changed flow, the loading, empty, error and success states of each screen, the accessibility of new controls, HTML mockups for a layout prose leaves open, asked in its own rounds of `U<n>` questions before any architecture question; `policy.design.ux` turns it `on` or `off`), `/bdk:design-architecture` writes the `## Acceptance scenarios` and `## Key decisions` of `issue.md` (it grills you in the conversation: each message asks every question whose prerequisites you have answered, with its recommended answer, also the assumptions it took from the code with their `file:line`, until nothing is left silently assumed; reply "yes" to take every recommendation, answer by number, or say "page" to answer on a Lavish page), and `/bdk:verify-design` checks them against the proposal and the code on the `bdk:verifier` agent. A failing check sends the draft back, at most `policy.budgets.verifier` times (3).

To shape a draft before it is checked, add what you want changed:

```text
/bdk:design add-csv-export quote every label, not only those with a comma
```

A call with such a revision request runs only `/bdk:design-architecture` and tells you what it changed; no check runs, so revising costs no verifier pass. Revise as often as you like, then run `/bdk:design add-csv-export` alone: that call checks the revised design once and asks for the gate.

Then the **design gate**: BDK asks you to approve the design, naming the files to read. Approve, or ask for changes: the draft runs again with your request, and BDK asks whether to revise more or to ask for the gate; only then the check runs again, once for all the revisions. With `policy.gates.design: auto` the gate approves by itself, unless the scope changed. When a criterion or the intent changed since propose, BDK first opens the **intent page** `.bdk/runs/<change>/design/intent.html` in your browser: the intent with every changed word struck, a card per change with why and the options weighed, every criterion before and after, and the flow before and after. It asks you to approve, under `manual` and `auto` alike. This is the one gate before the build: the plan has no gate of its own, its verifier checks it. On approval BDK writes the approved spec to the issue, with a comment summing up the gate. A change too large for one pull request may come with a proposal to split it into sub-issues; approve it, and each sub-issue becomes a Change of its own, `<change>-<key>`, that starts at the plan (`/bdk:plan add-csv-export-<key>`) and gets its own pull request ([sub-issues](/bdk/concepts/tracker-specs#sub-issues)).

**A light design.** A Change that leaves nothing open, such as counting a missing amount as 0, needs no design loop. Propose suggests a **light design** for it and you approve it (under `decide-and-record` it is taken). Then `/bdk:design` only writes the scenarios, from the acceptance criteria, and says the plan comes next; the plan's verifier checks the scenarios, and after the plan `/bdk:design` asks one gate for scenarios and plan together. When writing the scenarios turns up a decision after all, the full design runs instead.

## Plan

```text
/bdk:plan add-csv-export
```

`/bdk:plan-draft` cuts the work into parts, `plan/parts/01.md`, `02.md`, ..., each small enough for one agent, with the files it touches, the acceptance scenarios it makes true and its tasks. `/bdk:verify-plan` checks the plan; `bdk plan check` checks part sizes and dependencies, and computes the waves. The plan stays in `.bdk/runs/add-csv-export/plan/parts/` for you to read: [how a plan is cut](/bdk/concepts/stages#how-a-plan-is-cut) explains parts, waves and `depends-on`, the order execute builds them in, what to look for in a part file, and what each problem of `bdk plan check` means.

**Put the Change on its own branch now**: the build starts only from a clean tree, and the Change's commits never go to your base branch. The spec and the plan are under the git-ignored `.bdk/runs/`, so there is nothing of them to commit; commit what the design left in the tree (an ADR, a doc) with `/bdk:commit`.

```text
git switch -c add-csv-export
```

When you skip the branch, `/bdk:execute` creates one named after the Change. `/bdk:run` does all of this for you.

## Execute

```text
/bdk:execute add-csv-export
```

One lead agent builds the plan in your checkout, one part at a time, in plan order (wave by wave), each written test-first by `bdk:implementer` and then checked against its scenarios by `bdk:conformer`. Your test, lint and build commands run inside each part: the implementer sees the new acceptance tests fail before writing the code and every check pass after it, on the part's files, and the conformer runs them again after its fixes. The lead commits each part on the Change's branch before the next starts, and after each wave runs the wave check on everything the wave changed; `/bdk:repair-wave` repairs a red one. The slow suites wait for `/bdk:auto-review` ([where execute runs your checks](/bdk/concepts/orchestrators#where-execute-runs-your-checks)). By default the lead runs in the background and Claude tells you when it is done; `.bdk/runs/add-csv-export/execute/result.md` holds the result.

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

Findings marked `fix` become fix parts, built like any other part; the next round reviews only those fixes. The review ends when a round leaves nothing to fix, or after `policy.budgets.review-rounds` rounds (3). The summary is in `.bdk/runs/add-csv-export/review/result.md`.

## Close

```text
/bdk:close add-csv-export
```

BDK commits what is left, checks that the product matches the spec in the issue (`/bdk:spec-conformance`), pushes the branch, opens a pull request into the base branch (`--base <branch>` to choose it), and closes the issue with a comment naming the pull request. If the spec and the product disagree, it stops before the push and says where.

You review and merge the pull request.

## Let BDK run the whole way: `/bdk:run`

```text
/bdk:run "users can export the order list as CSV"
/bdk:run #42 #43 #44
/bdk:run --until design #42
```

`/bdk:run` builds a queue of Changes (from an intent, or from issues, in the order their "blocked by" links allow) and runs the same stages for each, on its own branch; a Change split at its design gate continues as one Change per sub-issue, and a sub-issue the design marked `full` gets a design of its own before its plan. It stops whenever a stage needs you: a gate, a question, a blocked part, a spent budget. A Change with a question about its acceptance criteria that only you may answer does not stop the queue: it is marked `needs-user`, and the run goes on with the next Change; answer it with `/bdk:design <change>`. Run `/bdk:run` with no arguments to continue where it stopped. With `--until <stage>` (`propose`, `design`, `plan`, `execute` or `auto-review`) it takes each Change through that stage and no further: `--until design` gives you the approved designs to read before anything is planned, `--until plan` the plans too. A later `/bdk:run` without `--until` continues each of them at its next stage. The final report lists the pull requests, every decision taken without you and every Change that needs you.

How far it goes without you depends on [gates and budgets](/bdk/concepts/gates-and-budgets). With the defaults it stops at every design gate and every triage.

## When something stops

Every stage writes its progress to files and starts at its first missing file. After a break, a stop for your decision or a crash, run the same command again: it continues. `bdk run status` (ask Claude to run it) shows the open stage of each Change and why it is open; `/bdk:<stage> <change>` continues it. The files of each stage are listed in [run state](/bdk/concepts/run-state).

## Other entry points

- **A bug:** `/bdk:debug "<what is broken>"` or `/bdk:debug #57`. BDK reproduces the bug on the running product, writes a one-part fix Change, asks you at the fix gate (`policy.gates.design`), builds and reviews it. Close it with `/bdk:close`. A reported symptom (an error, a crash, wrong output) goes here even when the fix turns out to be one line: the fix comes with a test that reproduced the bug. A related defect found on the way (another bug, or data the bug already wrote) is named in the diagnosis and the result, not fixed: it gets its own `/bdk:debug` or `/bdk:propose`.
- **Any pull request:** `/bdk:pr-review 123` reviews an open pull request, BDK's or anyone's, with the same group and integration reviewers and the same judge, and posts one GitHub review after you agree. Several at once: `/bdk:pr-review 7 8` reviews them in parallel and asks you once for all. After the author answered: `/bdk:pr-review --verify 7` checks each `blocker` and `should-fix` finding of your previous review at the new head, reviews the commits pushed since that review, resolves the threads of the fixed findings and posts what is left and what is new.
- **One block alone:** every block is a skill you can run by itself, for example `/bdk:e2e-check add-csv-export` to use the product as the Change's proposal says, or `/bdk:adr` to record a decision. The [skills reference](/bdk/reference/skills) lists them all.
