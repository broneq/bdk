# What each stage checks - and what it leaves alone

Every stage of BDK has one job, and the blocks in it are told as much what not to look at as what to look at. A design is about the product and the architecture, not code style. A review is about whether the product does what the Change promised, not about commas. This page says, per stage, what each block works from, what it produces or checks, and what it deliberately ignores.

Two principles run through all of them:

- **The author never checks its own work.** The design is checked by `bdk:verifier`, a separate agent on a fresh context; the plan the same; the code is conformed by `bdk:conformer`, not by the agent that wrote it; the spec is checked at close by a verifier that did not build the Change. A checker writes only its report, so it never ends up checking its own fix.
- **A claim is not evidence.** Verifiers check every statement about the code against the file and line it names, and treat what a design, a plan part or an implementer's report says the code does as a claim to verify, not as a fact.

## Propose

`/bdk:propose` fetches the issue with `bdk tracker fetch` (or, from your intent, creates one with `bdk tracker create`), saves the source (with its comments) word for word in `R/source/issue.md`, and writes the `## Proposal` of the issue body in `R/issue.md`: why the Change is needed, the intent quoted from the source (`### Intent`), every acceptance point of the source as an acceptance criterion with a stable id (`### Acceptance`, `AC-1`, `AC-2`, ...), what changes, what is out of scope, and its impact ([tracker specs](./tracker-specs.md#the-issue-body)). A conditional point keeps its condition, and a step the issue asks to do by hand is an AC too. It reads the issue or your intent, what the project already decided (the ADR index at `docs.adr.index` and the ADRs that bind the paths the Change touches, the glossary at `docs.glossary`, the architecture doc at `docs.architecture`, each when it exists), and the code only as far as the impact section needs to name files. From your intent it writes the body to `R/source/proposal.md` first and creates the issue from it; an existing issue gets the proposal at the design gate.

When an AC holds a condition on the code ("if the seed helper can ...") or names a symbol, file or count the source does not show to exist, `/bdk:recon` on `bdk:explorer` checks it in the code and writes the facts with `file:line`, no recommendation, to `R/explore/propose-recon.md`. Then propose asks every scope question in one round: two readings of the source, a condition recon found false or open, and every AC it would drop, narrow or reinterpret. Each answer is an entry of `R/scope-log.md`.

The acceptance criteria are the reference every later verifier checks against: `/bdk:verify-design`, `/bdk:verify-plan`, `/bdk:review-integration` (outside a review round) and `/bdk:spec-conformance` each read `### Acceptance`, the source and the scope log, and fail an AC the work drops or narrows without an entry `By: user`. Only you change an AC: no setting decides it, so under `policy.questions: decide-and-record` such a question stays open as an entry `By: needs-user`.

It leaves alone: how to build it and in which order (design and plan decide that), and mapping the code (design's first block does).

## Design

| Block | Agent | Works from | Produces or checks | Leaves alone |
|---|---|---|---|---|
| `/bdk:explore` | `bdk:explorer` (sonnet) | the proposal and propose's recon, then the code its nouns lead to, one level of callers and callees, their tests, the script and setup files behind your test command, your `CLAUDE.md` and `AGENTS.md`, the hooks of `.claude/settings.json`, your build, test and run docs | a code map, `R/explore/design-code.md`: what the Change touches, the patterns in use (a hook, wrapper or setup step that changes how a command runs included), the tests, the gaps, each with a file and line; then the answer to each follow-up question of the designer, `R/explore/followup-NN.md` | any approach or recommendation: facts only |
| `/bdk:explore-product` | `bdk:explorer` (sonnet), started beside `/bdk:explore` in the same message, only with a `tools.e2e` item | the proposal's `### What changes`, then your product, started and used as `tools.e2e` says on each process the Change changes | how the product behaves today there, `R/explore/design-product.md`: per process the commands, requests or page actions and what the product showed; nothing for a Change that only adds | an expected outcome or a verdict: what it shows today, nothing more |
| `/bdk:design-draft` | `bdk:designer`; it grills you through the main conversation, frontier after frontier, each question with its context, its source and a recommended answer, in your language (a Lavish page when you ask for one) | the proposal with its acceptance criteria, the source, the scope log, the explore index, the map and the follow-up answers it asked an explorer for (`Needs explore: <question>`) instead of reading the code beyond the map; the code itself when there is no map; your `CLAUDE.md` and `.claude/rules/`, the ADRs that bind the touched paths, the glossary and the architecture doc; the [rules](./rules.md) of stage `design`; `R/design/grilling.md` | the `## Acceptance scenarios` of the issue, runnable, that answer every AC, and its `## Key decisions`, each with its alternatives and why they lost, a scope-log entry for every change of an AC you agreed to, a proposed split into sub-issues (`R/design/split.json`) when the change is too large for one pull request, and the intent page `R/design/intent.html` for the gate when the scope changed | code, plan parts |
| `/bdk:verify-design` | `bdk:verifier` (opus) | the issue, the source, the scope log, your answers in `R/design/grilling.md`, a proposed split and its sub-issue bodies, the parent's key decisions for a sub-issue with a design of its own, the map, the code, the rules of stage `design` | every AC answered as the source and the log say, every claim about the code, scenario runnability, coverage of the proposal, decisions with real alternatives, concrete risks, the non-functional answers of a decision that changes a public interface, a data model or a trust boundary, readiness for a plan, the design rules kept, a split that gives every AC to a sub-issue with no blocked-by cycle, a sub-issue design that keeps the parent's decisions, no decision against an answer of yours | wording, style, a choice among valid alternatives the design argued |

The design is where the product's shape and the architecture are settled: where the logic lives, the shape of the data, the interfaces, how failures are handled, and the product points the proposal leaves open, such as formats, limits, defaults and what the user sees when something fails. Each such decision weighs at least two approaches, with their trade-offs and diagrams, and a self-critique of the chosen one: a bottleneck, a failure mode, a hidden cost, an unconfirmed assumption. A decision that changes a public interface, a data model or a trust boundary also answers the non-functional needs that apply to it: who may call it and which data it exposes, its cost at ten times today's load, how a failure in production is found, what happens to the data that exists, and whether existing callers and files keep working. The verifier fails a design that leaves out the security, compatibility or migration answer such a decision needs. A change to the data model is always put to you: approving a design is not approving a schema.

The scenarios it writes describe behaviour only, in WHEN / THEN form that can run against the product. They become the acceptance criteria of everything after. A Change with no behaviour to test (a refactor, tooling, docs) says `None.` under `## Acceptance scenarios` and names, in a `### Acceptance` section that ends `## Key decisions`, the decision that meets each AC. At the gate the issue body goes back to the tracker; a change too large for one pull request can be split there into sub-issues, each with its own scenarios and pull request ([sub-issues](./tracker-specs.md#sub-issues)). The designer marks each sub-issue `light`, whose scenarios it writes now, or `full`, which runs a design of its own after the gate, bound by the parent's key decisions: a large refactor designed one module at a time.

**A light design.** When the proposal leaves nothing open (no product or architecture decision, no data-model change, no public interface used outside the Change; the number of files does not count), `/bdk:propose` proposes a light design and you approve it, or `decide-and-record` takes it. Then `/bdk:design` runs only `/bdk:scenarios-draft`, in the main conversation: it writes the scenarios from the acceptance criteria and `None.` under `## Key decisions`, with no code map and no design verifier. `/bdk:verify-plan` checks those scenarios against the criteria, the source and the scope log, so their author still never checks them, and one gate after the plan approves scenarios and plan together and writes the issue to the tracker ([ADR-0032](../../adr/0032-light-design-and-sub-issue-designs.md)). When writing the scenarios finds a decision open after all, the design turns full. `/bdk:diagnose-bug` writes the scenario of a bug fix with the same block, from the reproduction.

A revision you ask for before the gate (`/bdk:design <change> <revision>`, or `Request changes` at the gate) runs `/bdk:design-draft` alone: the verifier runs once, when you ask for the gate, and the gate still needs a passing report that is current ([ADR-0032](../../adr/0032-light-design-and-sub-issue-designs.md)).

Before the first verifier pass, `bdk tracker check` reads `issue.md` without a model: a broken body format goes back to the designer, and an AC edited outside BDK since the last sync is put to you once, keep or restore, never taken silently ([checking the body](./tracker-specs.md#checking-the-body)).

A design fails verification for: an AC dropped, narrowed or reinterpreted without a scope-log entry `By: user` (a `Decided without the user:` line does not excuse it; an AC kept for one option only, such as a rule that holds under the default format and not under one the design adds, counts as narrowed), a false claim about the code, an AC with no scenario or decision that answers it, or one the design contradicts, a scenario that cannot run, an ignored failure path, a decision against the proposal, a broken design rule you did not agree to depart from.

## Plan

| Block | Agent | Works from | Produces or checks | Leaves alone |
|---|---|---|---|---|
| `/bdk:plan-draft` | `bdk:planner` | the issue (proposal, scenarios, key decisions; for a sub-issue also the parent's key decisions), the explore map, the code the design names with its callers and tests, and the [rules](./rules.md) of stage `plan` | plan parts: the exact files of each part, the scenarios it makes true (a scenario the code already satisfies is marked ` (behaviour present)`), and tasks with the file, the interface and what verifies it | code, the issue, and any product choice the design left open (named as a design gap instead) |
| `/bdk:verify-plan` | `bdk:verifier` (opus) | every part, the issue, `bdk plan check`, the rules of stage `plan` for each part's files | every named symbol and path exists as written, each scenario is owned by exactly one part, the ` (behaviour present)` markers match the code, every design decision is carried out, dependencies between parts, callers of a changed interface, the plan rules kept by each part | style of the parts beyond these |

The plan cuts the work so that one agent builds a part without coming back, in an order where each part finds what it uses already built. Each part carries every fact it needs, because its implementer reads only the part and the issue. A task never guesses a signature: every path and function it names comes from a file the planner read. Parts are held to `plan.part.max-tasks`, `plan.part.max-files` and `plan.part.max-bytes`.

### How a plan is cut

A plan is a directory of part files, `.bdk/runs/<change>/plan/parts/01.md`, `02.md`, ... Each part is a slice of the work that one implementer builds alone, and its frontmatter says how it fits with the others:

| Key | What it means |
|---|---|
| `id` | The file stem, quoted: `"02"` for `02.md`. |
| `depends-on` | The parts whose output this part uses, such as `["01"]`; `[]` when none. The part is built only after they are committed. |
| `files` | Every file the part creates or changes, tests included, as exact repository-relative paths. |

**Waves** follow from `depends-on` alone. A part with no dependency is in wave 1; any other part is one wave after its latest dependency. For example, with `02` and `03` depending on `01`, and `04` on `02`:

| Wave | Parts | Why |
|---|---|---|
| 1 | `01` | no dependency |
| 2 | `02`, `03` | both depend on `01` only |
| 3 | `04` | depends on `02`, which is in wave 2 |

The execute lead builds the parts one at a time in your checkout, in plan order: wave 1 first, the parts of a wave in ascending id, each committed on the Change branch before the next starts, so each part builds on the ones before it, and two parts of one wave may change the same file. After the last part of a wave, the lead runs the wave check, the checks of the `wave` point (such as the whole test suite and the type check) on everything the wave changed. The planner aims at the fewest waves the dependencies allow, since each wave runs that check once: `depends-on` lists only what a part really uses. A function that another feature's part calls, such as a report reusing a budget computation, goes into a wave-1 part, so the report does not wait for the budget commands; work no other part uses, such as a command only you call, leaves the early parts for a later wave when that adds no wave. Each part also keeps an eighth of `plan.part.max-bytes` free, so the fixes of a verification round fit without a new split.

**When you review a plan**, read each part file for:

- `## Goal`: what works after the part, in one or two sentences.
- `## Acceptance scenarios`: the scenarios of the issue the part makes true, each named by its heading (`- Scenario: Export skips void entries`). Each scenario belongs to exactly one part; `bdk plan check --issue` reports a scenario no part names, one two parts name, and a `Scenario:` line that names no heading of the issue as a `scenario-coverage` problem. Names match exactly: when the design renames a scenario, the plan follows. A scenario the code already satisfies ends with ` (behaviour present)`: the part only adds its test, which passes at its first run.
- `## Tasks`: numbered contracts, each with the `File` it changes, the `Interface` it adds or changes, and what verifies it (`Verified by`). A task names real paths and signatures; it holds no code. Each present scenario has a `Verified by` line of its own that ends `; it passes at its first run, the behaviour is present`, so a task that tests several scenarios can hold several; `bdk plan check` reports a present scenario without one as a `present-scenario` problem.
- The frontmatter: does `depends-on` name only parts whose output this one needs? Every extra edge adds a wave. A part has no other key: one that still holds `isolation` from an older plan is a `frontmatter` problem.

`bdk plan check <dir> --issue <issue.md>` prints the waves, a row per part with its size against the limits, and the problems it finds; without `--issue` (the fix parts of a review round, which cover findings, not scenarios) it skips the scenario check. What each problem means and what to do about it: [the problems of `bdk plan check`](/bdk/reference/cli#plan-check-problems).

## Execute

| Block | Agent | Works from | Produces or checks | Leaves alone |
|---|---|---|---|---|
| `/bdk:implement-part` | `bdk:implementer` (sonnet) | the part, its scenarios, the design, the [rules](./rules.md) for its files, your `CLAUDE.md` and `AGENTS.md`, the code each task builds on | acceptance tests first, seen red for the right reason, then the code, then your checks green | files outside the part, code no task asks for, git history (the lead commits) |
| `/bdk:conform-part` | `bdk:conformer` (sonnet) | the diff, the part, its scenarios, the rules, your project instructions | each changed line against the rules, the instructions and the tasks: the interface as specified, the test that verifies it, the code doing what the scenario says; fixes only what keeps behaviour (a name, a comment, dead code) | bugs and missing features (they need a test and a review), formatting a linter checks |
| `/bdk:repair-wave` | `bdk:implementer` (sonnet) | a red wave check, the parts of the wave, their diff since the wave's base, their scenarios | the files of the wave's parts edited so both parts' intent holds, the wave check green again | git history (the lead commits the repair), files outside the wave's parts |

Your test, lint and build commands run inside each part, not after the stage: the implementer runs the new acceptance tests red before any code and all checks green after it, the conformer runs them again after its fixes, and the lead runs the wave check once every part of a wave is committed; `/bdk:repair-wave` repairs a red one. The slow suites of the `review` point run first in the first round of review. [Where execute runs your checks](./orchestrators.md#where-execute-runs-your-checks) lists each run.

A part whose tasks contradict each other or their scenario is a plan defect: the implementer stops and says so instead of picking a side. Why: [ADR-0021](../../adr/0021-part-edits-only-its-files-contract-defect-stops.md).

One acceptance test is not seen red: the test of a scenario the part marks ` (behaviour present)`. `/bdk:plan-fixes` marks a scenario so when a review finding asks for its missing test and the code already does it; the implementer expects that test to pass at its first run and reports `green at first run (behaviour present)`. When the part and the code disagree (an unmarked test passes before any code, or a marked one fails), that is a plan defect too. Why the planner, not the implementer, decides this: [ADR-0022](../../adr/0022-test-first-proved-by-recorded-red-run.md). The lead agent only composes: it runs the parts in waves in one checkout, commits and keeps the state, and never writes product code.

## Review

A review round runs the group reviewers, the comment audit and your checks in parallel, then the spec check, the integration reviewer and the E2E check together, then the judge:

| Block | Agent | Looks for | Leaves alone |
|---|---|---|---|
| `/bdk:review-group` | `bdk:reviewer` (sonnet), one per group of files | behaviour at the edges (empty and missing values, signs and units, error paths) traced with a concrete input; tests that would not fail if the behaviour broke; changed lines that break a [rule](./rules.md) or your project instructions (`CLAUDE.md`, `AGENTS.md`, `.claude/rules/*.md` on the way to its files); outside input reaching a query, a shell, a file path or an eval unchecked; whether an earlier finding's failure still happens | formatting and style a linter checks; problems that need files outside its group |
| `/bdk:comment-audit` | `bdk:comment-auditor` (sonnet) | each comment the round adds (`bdk git comments`), judged against `BDK-CQ-4`, with its fix: functions named after the steps, a better name, a design pattern or an ADR | an allowed comment: a tool directive with its reason, a doc comment of a public library API, a licence header, an ADR pointer |
| `/bdk:review-integration` | `bdk:integration-reviewer` (opus) | each scenario followed from the product's entry point to its result (only outside a review round, whose spec check does that); each scenario proved by a test at a level that can prove it; contracts one part changes that another uses differently (fields, units, empty values, order, error codes, config keys, file formats); behaviour no scenario names | the line-by-line review the group reviewers did |
| `/bdk:spec-conformance --round` | `bdk:verifier` (opus) | the check of [Close](#close), run in every round so what close would refuse is fixed here: each scenario, acceptance criterion and key decision of the issue for the inputs it names (an absolute and a relative path), and behaviour a user can observe, such as an error message, that the issue does not describe | E2E results (the E2E tester logs its own failures); code quality |
| `/bdk:e2e-check` | `bdk:e2e-tester` (sonnet) | the running product, driven as a user would through up to 5 paths per user process the proposal adds or changes ([E2E checks](./e2e.md)) | the code: it judges only what the product shows |
| `bdk check prepare`, `bdk check record` | none | your test, lint and build commands, each run by the agent as its own Bash call | nothing else |
| `/bdk:judge` | `bdk:judge` (sonnet) | each finding traced through the code: does the failure really happen, or does a guard, a type or a test prevent it; does the rule or instruction it cites say that, for that file; then a level by what the product does | new problems; decisions (triage makes them) |

Every finding needs a failure scenario: the input and what goes wrong. The judge levels by the product's behaviour: `blocker` when the product breaks a scenario or the intent, the issue would not describe the product once closed (a spec check finding, even when the product works), an E2E path fails (even when a scenario words the promise more narrowly than the proposal), a check is red, a security hole, data loss or a regression; `should-fix` when it works but breaks a rule or a project instruction, has a named maintenance cost, or a scenario the Change owes has no test; a rule broken alone is never a blocker; a failure that does not hold is `not-a-problem`, not a lower level. Details are on [findings](./findings.md).

So a review is not a proofreading pass: style a linter can check is left to the linter, and a finding that cannot show a failure is dropped by the judge.

## Close

| Block | Agent | Checks | Leaves alone |
|---|---|---|---|
| `/bdk:spec-conformance` | `bdk:verifier` (opus) | the spec in the issue is true of the product after the Change (each scenario followed from its entry point, each AC for the inputs it names, each key decision kept), no E2E path failed (a path whose finding the last review round levelled `not-a-problem` is cleared and named), removed behaviour is gone, and nothing a user can observe (a command, option, output, exit code, endpoint, page, config key) is missing from the issue | code quality, test coverage, style (reviews own them); running the product or its tests |

The issue it passes is closed with the pull request as the record of what was built, so a gap here is a gap in that record. Every review round runs the same check first, so close fails only on what changed after the last round; when nothing changed after it and its check passed, close takes the round's trace over and checks only the E2E results and the living-documentation checks.

## Debug and PR review

- `/bdk:diagnose-bug` reproduces the bug on the running product before it reads the code for a cause, names a root cause only when the code shows it, and writes the fix as a one-part Change whose issue keeps the reproduction as its one scenario. It never changes what the project promised to fit the code, and says nothing is fixed until the part is built.
- `/bdk:pr-review` runs the group reviewers, the integration reviewer and the judge on any pull request, with the pull request's title, description and linked issues as the intent, and the one linked issue, fetched, as the Change's spec; it posts one review after you agree, and fixes nothing. With several pull requests it starts one lead each and asks once for all. `--verify` re-checks the `blocker` and `should-fix` findings of your previous review at the new head and reviews the commits added since it with the same blocks, posts one review of what is left and what is new, and resolves the threads of the fixed findings.

## Sources

- `plugins/bdk/skills/*/SKILL.md` of each block named on this page, and `plugins/bdk/agents/*.md`
