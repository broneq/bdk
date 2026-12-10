# Findings - what a review round reports, how it is judged and decided

A finding is one problem a review round found: a place, a summary, the evidence, and what it breaks when it breaks a rule or an instruction: a [rule](./rules.md) id, or the path of a project instruction file such as `CLAUDE.md`. Every finding goes through three steps, each by a different role: found, judged, decided.

```mermaid
flowchart TB
  F["found<br/>reviewers, spec check,<br/>integration reviewer,<br/>E2E check, red checks"] --> J["judged<br/>/bdk:judge sets a level"]
  J --> D(["decided<br/>/bdk:triage: you, or<br/>policy.gates.review auto"])
  D -->|"fix"| X["fix part, built,<br/>reviewed next round"]
  D -->|"accept"| A["closed: not a problem<br/>or accepted as is"]
  D -->|"defer"| L["later: listed in the<br/>pull request body,<br/>optionally a GitHub issue"]
```

## Where findings come from

| Source | Looks at |
|---|---|
| `/bdk:review-group` on `bdk:reviewer`, one per group of files | the diff of its group, against the rules for those files (`bdk rules for`), your project instructions on the way to them, and the Change |
| `/bdk:comment-audit` on `bdk:comment-auditor` | each comment the round adds, listed by `bdk git comments`, against `BDK-CQ-4`: a comment that explains code is a finding whose fix is a split, a name, a pattern or an ADR; a tool directive with its reason, a doc comment of a public library API, a licence header and an ADR pointer are allowed |
| `/bdk:spec-conformance --round` on `bdk:verifier` | the spec in the Change's issue (`issue.md`) against the product, as `/bdk:close` checks it before the pull request: a scenario, acceptance criterion or key decision the code breaks, behaviour (an error message, an option) the issue does not describe; the finding sits where the fix goes, in the code or in `issue.md` |
| `/bdk:spec-conformance --round`, source `living-docs` | what the diff leaves behind in the ADRs, the module map and the glossary against `BDK-ARCH-8`: a new module, domain term or decision none of them records; `should-fix` when it holds (a module the map lacks also turns `bdk arch check` red, which is its own `blocker`) |
| `/bdk:review-integration` on `bdk:integration-reviewer` | the whole diff: what breaks between the groups |
| `/bdk:e2e-check` on `bdk:e2e-tester` | the running product, along the paths of each user process the proposal adds or changes; a finding points at the proposal line in `issue.md` |
| `bdk check record --round` | your test, lint and build commands, run by the round's lead; a red or not-run check is a finding |

Reviewers only report: they change no code and decide nothing. A finding about an item of the Change's [rules checklist](./run-state.md#the-rules-checklist) names it (`--item 01.KD-1`); its level or decision closes the item for `/bdk:close`. The CLI stamps each finding's id (`f-` and 12 hex characters) from a dedupe key: the file, the line and the rule, or the normalised summary when there is no rule, and the checklist item when there is one. Two writers that log the same rule on the same line get the same id, and a red check recorded again in the same round adds no second finding.

## Levels

`/bdk:judge` traces each finding through the code and sets one level, by what the product does:

| Level | When |
|---|---|
| `blocker` | the product breaks an acceptance scenario or the intent of the Change; the issue would not describe the product once closed (a spec check finding that holds, even when the product works: close would refuse it); an E2E path fails (an E2E finding that holds: close refuses every failed path the review did not clear); a check is red; a security hole; data loss; a regression |
| `should-fix` | the product works, but the change breaks a rule or a project instruction, or has a concrete maintenance cost; or a scenario the Change owes has no test |
| `nice-to-have` | an improvement whose absence costs nothing concrete, including a test no owed scenario asks for |
| `not-a-problem` | the failure scenario does not hold, it is out of the Change's scope, already handled, or a duplicate |

A rule broken alone is never a `blocker` ([ADR-0006](../../adr/0006-finding-levels-follow-product-behaviour.md)). A finding whose failure does not hold is `not-a-problem`, not a lower level.

An E2E finding is a path the E2E tester saw fail, placed at the proposal line it comes from. It stays a `blocker` when the scenarios or the key decisions word that promise more narrowly than the proposal, or leave its input out: the proposal is the intent, so the review fixes the product (or you narrow the proposal at a manual review gate) instead of shipping a broken promise or stopping at close. An E2E finding whose observation the code does not give (a tester error) is `not-a-problem`; close then clears that failed path and names it, with the judge's reason, next to the `FAIL` verdict in the pull request.

The Change owes a scenario's test when the scenario is in its `issue.md`, or a plan part names it under `Acceptance scenarios` or `Verified by`. A missing test of such a scenario is `should-fix` while the behaviour is right, however the reviewer words it, so the review loop adds the test (a fix part may be a test alone, for behaviour already there); with the behaviour broken it is a `blocker`.

## Decisions

`/bdk:triage` gives each judged finding one decision: `fix`, `accept` or `defer` (a deferred finding can carry a GitHub issue, an existing one or one BDK creates). `/bdk:auto-review` lists every deferred finding under `## Deferred` of `review/result.md`, and `/bdk:close` copies that list into a `Deferred` part of the pull request body, so its reviewer sees what the review left for later. The policy below is what BDK recommends; with `policy.gates.review: auto` it decides that way without asking.

| Level | Recommended decision | In the last round the budget allows |
|---|---|---|
| `blocker` | `fix` | `fix` |
| `should-fix` | `fix` | `defer` |
| `nice-to-have` | `defer` | `defer` |
| `not-a-problem` | `accept` | `accept` |

With `policy.gates.review: manual` (the default) BDK asks you about every finding in one go, blockers first, each with its evidence, the judge's reason and the recommendation preselected. It opens a page where you pick per finding; when it cannot open one, it asks in the terminal. A finding you do not answer stays undecided, and the review waits for it.

## After the decisions

Findings decided `fix` become fix parts (`/bdk:plan-fixes`), built by the execute lead like any plan part. A finding that only asks for a missing test of something the code already does becomes a part that adds the test, with its scenario marked ` (behaviour present)`, so the implementer expects the test to pass at once instead of failing first. A fix part may add or correct a scenario under `## Acceptance scenarios` of `issue.md`, when the proposal or the key decisions already settle what it must say: the plan takes its WHEN and THEN from the code, the implementer writes no test for it, and the next round's spec check verifies what it says; a fix that needs a new product decision is left to you. The next round reviews only those fix commits, so a round never re-reviews what was already accepted. Its integration reviewer does not search the rest of the Change, but a defect it sees there while following a changed contract is logged like any other finding, with evidence that starts `Outside the fix scope:`, unless a finding of an earlier round already names it; the judge levels it and triage decides it. The review ends when a round has no `fix` decision; with a `fix` left after `policy.budgets.review-rounds` rounds it ends as blocked.

## Read them yourself

Each round keeps its findings in `.bdk/runs/<change>/review/round-N/`: `findings.jsonl` is the event log every role appends to ([run state](./run-state.md#review-the-findings-event-log)), and `review.md` is the judged round, written by `bdk findings report`. `bdk findings list <log>` prints the current view, and filters such as `--level blocker` narrow it.

## Sources

- `plugins/bdk/skills/review-group/`, `review-integration/`, `e2e-check/`, `judge/`, `triage/`, `plan-fixes/`, `auto-review/`
- `plugins/bdk/src/findings/` (`bdk findings`)
