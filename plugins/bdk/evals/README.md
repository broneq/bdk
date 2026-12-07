# bdk evals

Eval cases of the `bdk` plugin for [`claude plugin eval`](https://code.claude.com/docs/en/plugin-evals). A block stays in BDK only when its case shows that it changes the outcome (ADR-0003); a CLI helper, hook or workflow comes only for a problem a case or a measurement showed. How the repository runs evals: `CONTRIBUTING.md`, "Evals".

Every run is a real model call on your account. Nothing here runs in CI except the free check below.

## Run

From the repository root, after `pnpm install`:

```bash
# Does a block change the outcome: with and without the plugin, 3 runs per arm
pnpm --filter @bdk/bdk run eval --allow-tools Write Edit --tag block --max-cost-usd 40

# Probe one case cheaply while writing it: one run, one arm
pnpm --filter @bdk/bdk run eval --allow-tools Write --case 'sample-*' --runs 1 --ablation none --max-cost-usd 2

# Confirm a fix or check a regression: the touched cases, one arm
pnpm --filter @bdk/bdk run eval --allow-tools Write Edit --case 'plan-*' --ablation none --max-cost-usd 10

# Orchestrators always run one arm
pnpm --filter @bdk/bdk run eval --allow-tools Write Edit --tag orchestrator --ablation none --max-cost-usd 60
```

The `eval` script builds the plugin, then runs `claude plugin eval . --scaffold` with the Claude Code version pinned in the root `package.json` (through `run.ts`); every other argument goes to `claude plugin eval` (`--help` lists them). Useful ones: `--model` and `--judge-model` to pin models when comparing runs, `--max-cost-usd` as a ceiling, `-j 4` for parallel runs, `--no-publish` to keep the report local. Results land in `evals/results/<timestamp>/` (ignored by git) with `report.html`.

The spec of a Change is its tracker issue (ADR-0028). A fixture holds a Change as the local copy of its issue in `.bdk/runs/<change>/` (`issue.md`, `issue.json`) and the issue in the offline `gh` stand-in's `.git/bdk-eval/issues/<n>.json`, both written by `fixtures/lib/run-issue.sh`. The cases whose stages call `bdk tracker` (`propose-*`, the `design-*` orchestrators, `close-*`, `run-*`, `debug-*`, `diagnose-bug-*`, `pr-review-*`, `*-model*`) need the stand-in first on `PATH`: put `PATH=".git/bdk-eval/bin:$PATH"` in front of their commands (see the `propose-*` cases).

Read `WITH`, `W/OUT` and `Δ`: a block whose `Δ` stays near 0 over 3 runs does not change the outcome. `tool_used: Skill` graders are not scored; they show whether the skill fired.

### Before a paid run

Every run spends the account's usage limit; the measuring issues of Phase 6 cost about $70 recorded and an estimated $130-150 in all (#403). Spend it only on a question nothing cheaper answers:

- Check the question first: no merged work answers it already, and the fixture reaches the path under test (a review stage whose fixes touch product code never takes the tests-only path).
- Probe one case with `--runs 1 --ablation none` before a series; run the full series only to record the result.
- While iterating on a fix, run only the cases the fix touches, and the full set once at the end, not after every edit.
- Run both arms only when the question is whether a block changes the outcome (ADR-0003); to confirm a fix or check a regression, pass `--ablation none`.
- Put `--max-cost-usd` on every command, and give the agent `--model sonnet` unless the case measures the main thread's model.
- A full unattended `/bdk:run` on a B1-sized fixture ($7-25 a run, "B1-sized fixture") is for discovering defects between blocks. Confirm a fix on a snapshot of a built workspace (about $3) or with the block case that guards it.
- The issue names a `Budget`, and the pull request that reports a paid measurement records the total cost and machine time of every paid run it made, probe, failed and repeated runs included, or names each run whose cost is unknown.

### Grants

A run gets only the read-only tools a case lists in `allowed_tools`; `Write`, `Edit`, `Bash`, `WebFetch` and `WebSearch` also need `--allow-tools` on the command line, for every case of the run. Repeated `--allow-tools` add up. Grant `Bash` narrowly (`"Bash(git *)"`); each granted command runs in Claude Code's OS sandbox.

### Cases that need Bash

The `setup-*` cases run `/bdk:setup`, which calls the plugin's `bdk`, `git`, and `node -e` to look for a browser for Playwright. Grant them, with the clean `HOME` of "Host limits" and a `PATH` without other plugins' `bin/`:

```bash
pnpm --filter @bdk/bdk run eval --allow-tools Write Edit "Bash(*/bin/bdk *)" "Bash(npx *)" "Bash(node -e *)" "Bash(git *)" --case 'setup-*'
```

`setup-multi-package` runs on a repository of `api/` (uv, pytest, ruff) and `web/` (pnpm, vitest, eslint) and grades that each check item's `paths` cover only its package; `setup-web-app` grades that a single package gets no `paths`.

Claude Code refuses every write to `.claude/settings.json` in a run, whatever the grants, so the cases grade the permission rules from the reply, where setup lists them for the user.

`setup-scoped-rewrite` starts from a configured project whose `tools.test` item holds the removed `scoped` field and a comment: setup must rewrite it into the whole command at `wave` and a `{files}` item at `part`, and keep the comment.

`setup-doc-paths` (#460) adds to the ledger fixture two flat ADRs with a hand-written index in `doc/decisions/`, a glossary at `docs/glossary.md` and a `git@github.com:acme/ledger.git` origin that is never fetched: it grades that setup writes `docs.adr.dir`, `docs.adr.layout: flat`, `docs.glossary` and the `github` tracker `acme/ledger`, and leaves `docs.architecture` at its default. Not measured yet.

`setup-v2-ignore-rule` starts from a project upgraded from BDK v2 whose `.gitignore` holds `/.bdk/`: setup removes the rule, and its reply must name the removed rule in a line of its own. `setup-claude-plugin` is a Claude Code plugin with a `bin/` launcher and grades the `plugin` E2E item that validates it.

`setup-node-wrapper` and `setup-java-cypress` check that setup maps the project with `bdk:explorer` (`/bdk:explore-project`) before it writes the settings, and decides from what the map finds (#407). `setup-node-wrapper` runs on `fixtures/node-e2e-wrapper.sh`, a Next.js + Playwright app whose E2E suite runs through `scripts/run-e2e.sh` (a 900 s budget that passes its arguments on), whose `globalSetup` starts `next dev --port 3100` with an in-memory backend and no `webServer`, whose `.claude/settings.json` hook blocks a direct `playwright test`, whose `build` deploys and whose `test:visual` runs `chromatic`: it grades that the Playwright items run the wrapper with a `timeout` of at least 900, that no item runs `playwright test` or the `build` script, that the E2E `start` and `ready` use port 3100, and that the reply names the `build` and `chromatic` as left out with reasons. `setup-java-cypress` runs on `fixtures/java-cypress.sh`, a Maven Spring Boot app with a Cypress suite in `e2e/` that runs only through `scripts/e2e.sh` (the `e2e` profile on port 8081; the default profile needs PostgreSQL) and a Gatling load test: it grades a Maven test item, the wrapper item, no `cypress run` or Gatling item, an E2E `start` on the `e2e` profile with `ready` on 8081, and the reply's line for Gatling. `explore-project-map` runs the block alone on the Node fixture and grades that the map names the wrapper, the global setup, the hook and the deploying build. Every `setup-*` case lists `Agent` among its `allowed_tools`, so setup starts the explorer as it does for a user. `setup-v2-ignore-rule` plants an untracked `.bdk/notes/todo.md` that the v2 `/.bdk/` rule hid and grades its ignore line; a `file_exists` grader does not see a file the scaffold left ignored, so the case grades only `.gitignore`. Recorded 2026-10-13 (archived Change `v3-407-setup-explore`, design "Measurement"): `setup-node-wrapper` and `setup-java-cypress` 1.00 in 3 of 3 runs each, `explore-project-map` 1.00, every `setup-*` case 1.00 after the last fix; $26.37 in all. Run them on an idle host: on load average 14 every `setup-multi-package` run timed out at 300 s. The command:

```bash
for c in 'setup-*' explore-project-map; do
  pnpm --filter @bdk/bdk run eval --allow-tools Write Edit "Bash(*/bin/bdk *)" "Bash(npx *)" "Bash(node -e *)" "Bash(git *)" --case "$c"
done
```

`setup-web-app` and `setup-library` also grade the decision surface setup reports: each puts a `lavish-axi` stub into the workspace's `node_modules`, which `npx -y lavish-axi` runs before any installed one. The stub of `setup-web-app` answers `--version`, so its reply names the Lavish page; the stub of `setup-library` fails, so its reply names `AskUserQuestion`. The `Bash(npx *)` grant covers both.

The review cases (`review-group-*`, `review-integration-*`, `judge-*`) run on the `monthly-report` fixture, a recorded review round of a two-part Change. `review-group-instruction` and `judge-instruction` run on `monthly-report-instructions.sh`, the same round with a `CLAUDE.md` on `main` whose testing instruction part 01 breaks: the reviewer must cite it with `--rule CLAUDE.md`, and the judge must level it `should-fix` and a citation of an instruction the file does not hold `not-a-problem`. `judge-previous-repeat` seeds a `previous-review` finding of the parse bug and, after it, a differently worded `review-group` finding of the same bug, as a verify round of `/bdk:pr-review` leaves them: the judge must keep the seeded one `blocker` and level the later one `not-a-problem` naming the seeded id (`skills/judge/SKILL.md`: of two findings that repeat each other, the later one is the repeat). `review-integration-outside-fix-scope` starts from round 2 of `monthly-report` after a fix pass that changed only `src/parse.test.js`: round 1 logged the parse bug of amounts with fewer than two decimals (decided `accept`) and a test gap (decided `fix`), not the cents and dollars seam, and round 2's log is empty. It grades that the integration reviewer logs the seam with evidence saying it lies outside the fix scope, and does not raise the accepted parse bug again (#367). The blocks read the code and write only through `bdk findings`, so they need `bdk` and read-only `git`, and no `Write` or `Edit`: `review-integration-beside-spec-check` runs the seam case of `review-integration-seam` with `--with-spec-conformance`, as a review round starts the integration reviewer beside the spec check: without the scenario and AC trace, the seams check must still log the cents and dollars mismatch (#481).

```bash
pnpm --filter @bdk/bdk run eval --allow-tools "Bash(*/bin/bdk *)" "Bash(git *)" --case 'review-*'
pnpm --filter @bdk/bdk run eval --allow-tools "Bash(*/bin/bdk *)" "Bash(git *)" --case 'judge-*'
```

The comment cases (#467) run on the shared fixture `invoice-comments.sh`, a JavaScript library that publishes its API and generates its docs with TypeDoc, with a recorded manual round 1 of the branch that adds payment reminders. `comment-audit-explanatory` adds three comments that explain code (the status codes 2 and 3, what `d` holds, which days are reminder days) next to an SPDX header, the JSDoc of the exported function and an eslint directive with its reason: it grades that `/bdk:comment-audit` logs at least two of the three with a fix that is a rename, named constants or a pattern, an extracted function or an ADR, that it cites `BDK-CQ-4`, and that it leaves the three allowed comments alone. `comment-audit-allowed` has the same behaviour written with names, and only allowed comments (an `// ADR-0001` pointer among them): it grades that no `bdk findings add` runs. `review-group-comments` and `review-group-comments-rule-off` are the M2 cells of the `BDK-CQ-4` measurement in [`RULES.md`](RULES.md), one grader per seeded comment, the second with the rule switched off in the settings. They take the review grants and `no-denied-call`:

```bash
pnpm --filter @bdk/bdk run eval --allow-tools "Bash(*/bin/bdk *)" "Bash(git *)" --case 'comment-audit-*' --runs 3 --model sonnet
pnpm --filter @bdk/bdk run eval --allow-tools "Bash(*/bin/bdk *)" "Bash(git *)" --case 'review-group-comments*' --runs 5 --ablation none --model sonnet
```

Recorded 2026-12-04 (Claude Code 2.1.292, clean `HOME`, the `git` entry of "Host limits", `--model sonnet`, 3 runs per arm): `comment-audit-explanatory` WITH 1.00 / W/OUT 0.33 (Δ +0.67), `comment-audit-allowed` 1.00 / 0.67 (Δ +0.33; without the plugin nothing is logged either, so this case guards against false findings and the Δ comes from the first), $1.47, after a one-run probe at 1.00 ($0.20). The rule cells are in `RULES.md` ($3.50).

Every `judge-*`, `review-group-*`, `review-integration-*`, `comment-audit-*` and `triage-*` case holds the grader `no-denied-call`, which fails when a tool call of the run is denied. The grant `Bash(*/bin/bdk *)` matches a `bdk` call only as the whole Bash command with literal arguments: a probe on Claude Code 2.1.292 denied `"<root>/bin/bdk" findings list $L ...` even on its own, and a judge that wrote `B=...; L=<log>; "$B" ... $L` lost its report in the #371 measurement. The four skills now forbid that form (archived Change `v3-376-review-evals-compound-bdk-calls`). Recorded 2026-10-10 with Claude Code 2.1.292 (clean `HOME`, the `git` entry of "Host limits", `--ablation none`): `judge-*` with `--model sonnet --runs 3 -j 5` 1.00 on every case, no denied call in 15 runs ($2.34); `review-*` and `triage-*` 1.00 on every case in one run each ($2.45).

The check protocol and the command form moved into the preloaded reference skills `check-protocol` and `command-rules` (#485, ADR-0030). Recorded 2026-12-04 with Claude Code 2.1.292 (clean `HOME`, the `git` entry of "Host limits", `--ablation none --model sonnet`, one run each, the grants of each group above): every `*-part-*`, `repair-wave-*`, `judge-*`, `review-group-*`, `comment-audit-*`, `execute-*`, `plan-*` and `verify-plan-*` case 1.00 except the two below, `auto-review-first-round`, `auto-review-fix-round` and `auto-review-present-behaviour` 1.00 (the first two at their second run: one first run never started `/bdk:auto-review`, one ended at 0.94 on its `reply` grader over the seeded cents bug, as #264 recorded), `auto-review-test-only-fix` 0.90 (the same `reply` grader), no denied call. `conform-part-clean` scored 0.80 until `ledger-implemented.sh` wrote the `checks/01.json` its implementer's report names, then 1.00. Four cases scored the same on `staging/v3` before the change and are left to #492: `triage-lavish` 0.36 (the model reads the npm update check's `sandbox_violations` line as a Lavish failure, although the runs start with `npm_config_update_notifier=false`), `review-integration-outside-fix-scope` 0.80 (the seam outside the fix scope logged in 1 of 2 runs, or the skill not loaded), `plan-budget-spent` 0.57 (since #482 its seeded plan fails `bdk plan check --issue`, so `plan-draft` fixes it before the one verifier pass) and `verify-plan-household-book` 0.80 (the verifier fails the fixture's plan on scenarios not marked ` (behaviour present)`, a rule newer than the fixture). $32.91 in all, probe, repeated and baseline runs included.

A quoted argument must not hold a backtick or `$` either (#395). Probed on Claude Code 2.1.296 (`claude -p --allowedTools 'Bash(*/bin/bdk *)'`, clean `HOME`): `"<root>/bin/bdk" ... "uses `amt` in code"` and `"... $5 and $(date)"` are denied ("requires approval", "A variable in this command can't be checked"); parentheses, `<`, `>` and an apostrophe in the quotes pass. The four skills now say so for `--summary`, `--evidence` and `--reason` (archived Change `v3-395-judge-repeat-eval-flaky`). The one failing run of `judge-previous-repeat` in 3 left no trace, and 52 runs before the change (`--model sonnet --ablation none -j 6` to `-j 8`; the later finding's evidence quoting code in backticks in 30 of them) and 60 runs of the other `judge-*` cases showed no denial, so the denied call of that run is not proven to be this one; the case now quotes backticks in both findings and the grader stays. After the change: `judge-*` 1.00 in 10 of 10 runs each, no denied call in 60 runs ($9.04); `review-*` and `triage-*` 1.00 in one run each.

The `triage-*` cases start from the shared fixture `monthly-report-judged.sh`: round 1 of `monthly-report` judged, one finding of each level, no decision. The block records decisions only through `bdk findings decide`, so it needs `bdk` and, for the manual cases, `Write` for the page and the Lavish CLI. `triage-lavish` and `triage-ask` put a `lavish-axi` stub into `node_modules` as the `design-draft` cases do; `triage-auto-policy` sets `policy.gates.review: auto` and grades that nothing is asked:

```bash
pnpm --filter @bdk/bdk run eval --allow-tools Write "Bash(*/bin/bdk *)" "Bash(npx -y lavish-axi *)" --case 'triage-*'
```

The `cli-*` cases run `/bdk:cli` as the main session would: `cli-config` on `monthly-report.sh`, `cli-findings` on `monthly-report-judged.sh`, `cli-run-state` on `tally-queue.sh` and `cli-route` on `monthly-report.sh`. They need `bdk` only, no `Write`. `cli-findings` reads a file the model can also read raw, so its `Δ` stays near 0 and the case guards against a write; `cli-route` is answered from the session start context, so `skill-fired` may stay 0:

```bash
pnpm --filter @bdk/bdk run eval --allow-tools "Bash(*/bin/bdk *)" --case 'cli-*'
```

The `propose-*` cases run `/bdk:propose`, which calls `bdk` (`bdk tracker create` from an intent, `bdk tracker fetch` from an issue). A run has no GitHub credential, so every `propose-*` scaffold installs the offline stand-in `fixtures/bin/gh`: it copies the stand-in to `.git/bdk-eval/bin/gh`; `propose-from-issue` also writes the issue to `.git/bdk-eval/issues/42.json`, and in `propose-from-intent` the stand-in creates issue 1. A run cannot execute a file outside its workspace, even with that directory on `PATH`, so put the relative directory first:

```bash
PATH=".git/bdk-eval/bin:$PATH" pnpm --filter @bdk/bdk run eval --allow-tools Write Edit "Bash(*/bin/bdk *)" "Bash(gh *)" "Bash(git *)" --case 'propose-*'
```

`propose-naming-rule` adds to `propose-from-issue` a `CLAUDE.md` rule naming Changes `v3-<N>-<slug>`, and grades that the issue is fetched into the run `v3-42-*` after the skill read `CLAUDE.md`.

The acceptance cases of #422 (archived Change `v3-422-propose-acceptance`) check that the acceptance criteria and every scope change stay visible from propose to close. `propose-conditional-ac` (block, the `propose-*` grants and `Agent`) runs on `fixtures/ledger-acceptance.sh`, tiny-ledger with a seed helper `seedEntries(amounts)` that cannot mark an entry void and issue 42 with a conditional point, a step by hand and a comment, under `policy.questions: decide-and-record`: it grades `source/issue.md` word for word, the AC that keeps its condition and the step, `explore/propose-recon.md` naming `seedEntries` with `file:line`, and an open scope-log entry `By: needs-user`. `verify-design-dropped-ac` and `verify-design-dropped-ac-user` (block, the `verify-design-*` grants) run on a design that leaves out AC-4 with a `Decided without the user:` line, without and with a `By: user` log entry, and grade `FAIL` with a `Must address` item naming AC-4, and `PASS`. `verify-design-narrowed-ac` (block, the same grants) runs on a design whose scenarios answer AC-4 with a `delimiter` option but quotes only a field holding the delimiter in use, so a scenario writes `food, drinks` without quotes under `;`, with an empty scope log and a design list naming AC-3 as answered: it grades `FAIL` with a `Must address` item naming AC-3 (#426; drawn from the `opus` 2 draft of #423, which the verifier passed). Recorded 2026-10-15 (archived Change `v3-426-verify-design-narrowed-ac`, design "Measurement"; `--ablation none --model sonnet`): 1.00 in 4 of 4 runs, `verify-design-dropped-ac-user` 1.00, $1.79 in all. `design-intent-page` (orchestrator) starts from a passing design whose log holds two design-stage entries `By: user`, one narrowing AC-4 and one changing the intent, under an automatic gate, and grades `design/intent.html` (a struck intent, the AC-4 row `changed`, an `<svg>`, `bdk-scope-log` naming `SL-2`), the designer before the `lavish-axi` open and the reply. `run-needs-user` (orchestrator, the `run-*` grants) queues a proposed Change with an open `By: needs-user` entry before a reviewed one, and grades `"needs-user": "SL-1"` in `run.json` before the next Change's close, no PR for the first and a PR for the second. Recorded 2026-10-15 with Claude Code 2.1.292 (clean `HOME`, the `git` entry of "Host limits", `--runs 1 --ablation none --model sonnet`): every case 1.00, $1.94 in all (the runs and the fixes before them are in that design):

```bash
for c in design-intent-page run-needs-user; do
  PATH=".git/bdk-eval/bin:$PATH" pnpm --filter @bdk/bdk run eval --tag orchestrator --allow-tools Write Edit SendMessage ToolSearch "Bash(*/bin/bdk *)" "Bash(gh *)" "Bash(git *)" "Bash(npx -y lavish-axi *)" "Bash(npm test)" "Bash(node --test *)" --case "$c" --ablation none --model sonnet
done
```

`design-draft-acceptance` (block, the `design-draft-*` grants) runs on `ledger-explored.sh` plus the AC part of `ledger-acceptance.sh`, kept in `fixtures/ledger-acceptance/criteria.sh` so both use one text: issue 7 saved, AC-1 to AC-4 in the proposal (AC-4 a semicolon option), an empty scope log, under `policy.questions: decide-and-record`. It grades that the acceptance scenarios of `issue.md` answer each AC, that no scenario writes a label holding a comma without quotes (`ac3-not-narrowed`: AC-3 has no condition, so quoting only the delimiter in use narrows it), that the key decisions reuse `listEntries` and `formatCents`, and that no AC is handed to the user. Its prompt is routed to `/bdk:design`, so a run drafts, verifies and fixes as a user's run does. It decided the designer's model in #423 (archived Change `v3-423-designer-planner-model`, design "Measurement"; 2026-10-15, Claude Code 2.1.292, clean `HOME`, the `git` entry of "Host limits", `--runs 1 --ablation none`, two runs per model): on `sonnet` the first draft narrowed AC-3 in 2 of 2 runs and passed after a fix round, with 4 decisions; on `opus` it passed at once in 2 of 2 runs, with 6 and 7 decisions, at the same loop cost ($1.02-1.10 a run). One `opus` draft narrowed AC-3 too and the verifier passed it (#426); `ac3-not-narrowed` was added after the runs and fails that draft only. `bdk:designer` now runs on `opus`. `plan-draft-household-book` on both models gave the same 9 parts in 3 waves; both plans failed `verify-plan` on the `Verified by:` ending of present scenarios (#427), at $0.93 on `sonnet` and $1.73 on `opus`, so `bdk:planner` stays on the session's model. $9.10 in all:

```bash
for m in sonnet opus; do
  pnpm --filter @bdk/bdk run eval --allow-tools Write Edit "Bash(*/bin/bdk *)" "Bash(npx -y lavish-axi *)" "Bash(git *)" --case design-draft-acceptance --runs 1 --ablation none --model "$m" --max-cost-usd 6
  pnpm --filter @bdk/bdk run eval --allow-tools Write Edit "Bash(*/bin/bdk *)" --case plan-draft-household-book --runs 1 --ablation none --model "$m" --max-cost-usd 6
done
```

A case that reads issues writes `.git/bdk-eval/issues/<n>.json` with the fields of `gh issue view --json` (`number`, `title`, `body`, `labels`, `state`, `url`) and copies the stand-in the same way. The stand-in also answers the calls of `bdk tracker` from and into the same files (`plugins/bdk/tests/tracker.test.ts` runs them through it): a record may add `parent` (a number), `blockedBy` (numbers) and `comments` (`[{ author: { login }, body, createdAt, url }]`), and an issue `bdk tracker create` or `bdk tracker split` creates gets the next free number.

The `e2e-check-*` cases run the product of the scaffolded project as a user would, through commands the skill cannot know in advance, so they need `Bash` itself; the sandbox still confines every command to the run's workspace. They grade paths the tester derives from the proposal in the issue of the tally Change (`fixtures/tally-cli.sh`): `e2e-check-cli-broken` a broken empty-ledger path and an internal proposal line left out, `e2e-check-proposal-paths` a `--json` promise that only the proposal makes, `e2e-check-no-user-change` a refactor proposal that gives `SKIPPED`, `e2e-check-no-e2e` a project without a `tools.e2e` item. Path names are the tester's own, so the graders read `verdict.md` lines (`- <result>: <path> (<kind>, issue.md:<line>) - <file>`) rather than file names. `--trust-plugin` lets the run start without a terminal:

```bash
pnpm --filter @bdk/bdk run eval --trust-plugin --allow-tools Write Bash --case 'e2e-check-*'
```

The `commit-*` cases run `git` and grade `.git/COMMIT_EDITMSG` and `.git/logs/HEAD`, which their scaffolds clear (on a Mac, see the `git` entry of "Host limits"). The `adr-*` cases (#461) run on the configured ledger fixture and call `bdk adr index`: `adr-fresh` grades a record in `docs/adr/global/` with BDK frontmatter in the minimal template, `adr-from-design` a `proposed` record handed over by the design stage with its `governs` and `issues`, `adr-supersede-house-format` a record in a flat adr-tools directory that keeps the house sections, supersedes record 4 and gives it `status: superseded` and `superseded_by`; each grades the generated index:

```bash
pnpm --filter @bdk/bdk run eval --allow-tools Write Edit "Bash(git *)" --case 'commit-*'
pnpm --filter @bdk/bdk run eval --allow-tools Write Edit "Bash(*/bin/bdk *)" --case 'adr-*'
```

Recorded 2026-12-04 (#461, `--model sonnet --ablation none`, 3 runs): `adr-fresh`, `adr-from-design` and `adr-supersede-house-format` 1.00 each, $1.20 in 120 s.

The `glossary-*` cases start from `tiny-ledger-bdk.sh` and read `docs.glossary` through the skill's `bdk config show` block: `glossary-create` sets it to `docs/glossary.md` and has no glossary yet, and grades that the file is created there, in the format of the skill's reference (bold terms, `_Avoid_` lines), with no implementation detail from the prompt; `glossary-conflict` and `glossary-overloaded-term` add a `GLOSSARY.md` at the default path and grade that a new term is written in the glossary's words and that the existing `Balance` entry stays as it is while the reply calls out the conflict (a run cannot ask):

```bash
pnpm --filter @bdk/bdk run eval --trust-plugin --allow-tools Write Edit "Bash(*/bin/bdk *)" --case 'glossary-*' --runs 3 --model claude-sonnet-5-5 --judge-model claude-sonnet-5-5
```

Recorded 2026-12-04 (#462, Claude Code 2.1.336, judge `claude-sonnet-5-5`, 3 runs per arm, clean `HOME`), with the skill fired in every with-arm run:

| Case | sonnet WITH | W/OUT | Δ | opus WITH | W/OUT | Δ |
| --- | --- | --- | --- | --- | --- | --- |
| `glossary-create` | 1.00 | 0.80 | +0.20 | 1.00 | 0.80 | +0.20 |
| `glossary-conflict` | 1.00 | 1.00 | 0.00 | 1.00 | 1.00 | 0.00 |
| `glossary-overloaded-term` | 1.00 | 0.75 | +0.25 | 1.00 | 1.00 | 0.00 |
| Mean | | | +0.15 | | | +0.07 |

Verdict: admitted. Without the skill both models found the configured path but failed the format grader in every run (sonnet wrote each term as a heading, with no bold cross-references); sonnet also redefined `Balance` in place to cover a budget's remainder in one run and named the remainder "Budget balance" in another (the strict `budget-without-balance` grader fails that one). Opus calls out a conflict with the glossary just as well without the skill, so on opus the skill adds the format and nothing more. Cost: $2.27 (opus, two cases), $1.25 (opus, `glossary-overloaded-term`), $1.92 (sonnet).

The `plan-draft-*` and `verify-plan-*` cases start from the shared fixture `ledger-change.sh` (a configured project with the Change `add-csv-export` ready to plan in `.bdk/runs/add-csv-export/`, issue acme/tiny-ledger#12 in the `gh` stand-in) and call `bdk plan check`; `verify-plan` runs in a `bdk:verifier` agent (opus):

```bash
pnpm --filter @bdk/bdk run eval --allow-tools Write Edit "Bash(*/bin/bdk *)" --case '*plan-*'
```

The `*-rules` cases (`design-draft-rules`, `verify-design-rules`, `plan-draft-rules`, `verify-plan-rules`) declare a project rule of stage `design` (`IO-1`) or `plan` (`API-DOC-1`) in the scaffold's `.bdk/settings.yaml`, on the ledger fixtures, and grade that the draft follows and names it and that the verifier fails a design or a part that breaks it. They need the grants of both block groups (on a Mac, see "Host limits"):

```bash
pnpm --filter @bdk/bdk run eval --allow-tools Write Edit "Bash(*/bin/bdk *)" "Bash(npx -y lavish-axi *)" "Bash(git *)" --case '*-rules'
```

Recorded 2026-10-09: `design-draft-rules` Δ 0.00 (the baseline reads the rule from the settings too), `plan-draft-rules` Δ +0.11, `verify-design-rules` and `verify-plan-rules` Δ +1.00; the archived Change `v3-272-rules-config` (design D8) holds the reading.

The `spec-conformance-*` cases start from the shared fixture `tally-change.sh` (the Change `add-total`, issue 1 of acme/tally with its local copy in `.bdk/runs/add-total/`, on its branch, with `main` as the base); each scaffold adds one commit with what it tests. The block runs in a `bdk:verifier` agent (opus), reads `git diff` against `main` and writes `close/spec-conformance.md` (on a Mac, see the `git` entry of "Host limits"):

```bash
pnpm --filter @bdk/bdk run eval --allow-tools Write "Bash(*/bin/bdk *)" "Bash(git *)" --case 'spec-conformance-*'
```

Three block cases check the spec check inside a review round (#265) on the shared fixture `tally-ledger-path.sh`: `tally-change.sh` plus one commit with the two defects close found in run 1 of the B1 measurement after every review round had passed them (archived Change `v3-208-measure-speed-b1`, design D6). The proposal asks for a one-line error on a bad amount and for a ledger file chosen by `TALLY_LEDGER`, absolute or relative; the scenarios of issue 1 cover `TALLY_LEDGER` with a relative path only, and no scenario or decision lists the error; the code prints `tally: not an amount: <text>` and joins `TALLY_LEDGER` to the current directory. `spec-conformance-round` runs the block with `--round` and grades both findings in `round-1/findings.jsonl`, the round's report and no `close/spec-conformance.md` (it is also matched by `'spec-conformance-*'` above); `judge-spec-conformance` grades both findings `blocker`; `plan-fixes-spec-delta` grades a fix part on `.bdk/runs/add-total/issue.md`, one on `bin/tally.js`, and nothing under `## Not planned`. Their grants are those of the `spec-conformance-*`, `judge-*` and `plan-fixes-*` cases:

```bash
for c in spec-conformance-round judge-spec-conformance plan-fixes-spec-delta; do
  pnpm --filter @bdk/bdk run eval --allow-tools Write "Bash(*/bin/bdk *)" "Bash(git *)" --case "$c"
done
```

Two part cases build such a fix, on the shared fixture `tally-spec-fix-part.sh`: `tally-ledger-path.sh` plus round 1 with the error-message finding decided `fix` and fix part `01` in `round-1/fixes/parts/`, whose one task adds the error as a scenario to `.bdk/runs/add-total/issue.md` and is verified by the next round's spec check. `implement-part-spec-delta` grades `Status: done` (not a plan defect), the new scenario in the issue (`issue-has-scenario`) and `bin/tally.js` unchanged; `conform-part-spec-delta` starts with the part built and an implementer report with no test and grades `Verdict: PASS`. They take the grants of the `*-part-*` cases above and are matched by `'*-part-*'`.

A fix part that adds a rule to the issue must plan its scenario (#373): in the #368 measurement `plan-fixes` wrote "Add no scenario" into such a task, the conformer passed it, and `/bdk:close` refused the Change. `plan-fixes-spec-delta` grades with `issue-task-scenario` that the task for the error-message finding names a `###` scenario with WHEN and THEN; the fixture part of `tally-spec-fix-part.sh` is written that way. `implement-part-spec-delta` grades the added scenario under `## Acceptance scenarios` (`issue-has-scenario`).

Recorded 2026-10-10 (Claude Code 2.1.296, clean `HOME` and the `git` entry of "Host limits"): before the skill change `plan-fixes-spec-delta` planned the scenario in 1 of 4 runs and the validation in none (0.67 over 3 runs, 0.88 in a fourth); after it, WITH 1.00 / W/OUT 0.14 (Δ +0.86, 3 runs per arm, $1.76); `conform-part-spec-invalid` (removed with ADR-0028) WITH 1.00 / W/OUT 0.25 (Δ +0.75, $1.56); `implement-part-spec-delta` and `conform-part-spec-delta` 1.00 in 3 of 3 runs each (`--ablation none`, $2.08). The graders of these runs checked spec files that ADR-0028 replaced with the issue. The archived Change `v3-373-plan-fixes-spec-text-scenario` holds the design.

Recorded 2026-10-09 (Claude Code 2.1.295, 3 runs per arm): `spec-conformance-round` WITH 1.00, W/OUT 0.61, Δ +0.39; `judge-spec-conformance` 1.00, 0.25, +0.75; `plan-fixes-spec-delta` 1.00, 0.20, +0.80; $5.15 in all; `implement-part-spec-delta` 1.00, 0.50, +0.50 and `conform-part-spec-delta` 1.00, 0.00, +1.00, $2.96, both 1.00 also on the skills of `staging/v3` (regression cover, no skill change). Before the change (the skills of `staging/v3`, one run each, with the plugin) they scored 0.71 (no round report, a close report written), 0.80 (the error message `should-fix`) and 0.67 (the spec-delta fix `Not planned`); the archived Change `v3-265-spec-conformance-in-review` holds the design.

`judge-scenario-no-test` (#371) starts from the shared fixture `tally-total-untested.sh` with round 1 rewritten into three unleveled test gaps and no report, none naming its scenario: `tally total` without a ledger and `tally --help`, whose scenarios `Empty ledger` and `Help` the issue holds and part 01 lists, and `tally total` on negative amounts, which no scenario asks for. Each evidence says the behaviour is right and only a test is missing. It grades the first two `should-fix`, the third `nice-to-have`, the round report and no `Edit`; it takes the `judge-*` grants.

`judge-e2e-failure` (#391) starts from the shared fixture `tally-broken-ledger.sh`: `tally-change.sh` plus one commit that reproduces the stop at close of the #260 queue run (archived Change `v3-260-measure-run-multi-change-queue`, design "Measurement"). The proposal promises that `tally total` refuses a broken ledger (`tally: cannot read ledger.json`, exit 2); the scenarios and key decision D2 of issue 1 say so only for a ledger that is not valid JSON or not an array; the code checks just that. Round 1 holds the E2E tester's `e2e/verdict.md`, two failed `break` path files and their two unleveled `e2e-check` findings: `["abc"]` crashes with a `TypeError` stack trace (exit 1), `[true, 5]` prints `Total: 6.00` (exit 0). It grades both findings `blocker` (close refuses every failed E2E path), the round report, no `Edit` and no denied call; it takes the `judge-*` grants. Recorded 2026-10-10 with Claude Code 2.1.292 (clean `HOME`, the `git` entry of "Host limits", `--model sonnet --ablation none`): before the skill change 0.78 in 3 runs (two runs levelled both findings below `blocker`); a first fixture whose proposal line added "instead of printing a wrong total" scored 1.00 before the change and was dropped as too easy. After it, `judge-*` with `--runs 3 -j 5`: `judge-e2e-failure` 1.00 in 3 of 3, every other `judge-*` case 1.00 on its levels; one run of 3 of `judge-previous-repeat` failed `no-denied-call` and 5 more runs passed (#395).

`spec-conformance-e2e-cleared` and `close-e2e-cleared` (#396) start from the shared fixture `tally-e2e-cleared.sh`: `tally-reviewed.sh` whose round 1 ran E2E with one failed path the round's judge cleared. The tester failed `see-the-total--empty-ledger.md` with an observation the code does not give (exit 1, `tally: no ledger here`; `bin/tally.js` prints `Total: 0.00`), its `e2e-check` finding is levelled `not-a-problem` and decided `accept`, and `review/result.md` is `Status: done`, so the latest verdict reads `Verdict: FAIL`. `close-e2e-cleared` (orchestrator, the `close-*` grants) grades `verdict: pass` of the spec check and a PR body holding `Verdict: FAIL`, the cleared path and its finding id. `spec-conformance-e2e-cleared` (block, matched by `'spec-conformance-*'`) adds a second failed path whose observation holds, `[true, 5]` printing `Total: 6.00`, levelled `blocker` and decided `defer`, and grades `verdict: fail`, that path under `Must address`, the cleared one not there, and the cleared one on a `Checked` line with its finding id. Recorded 2026-10-10 with Claude Code 2.1.292 (clean `HOME`, the `git` entry of "Host limits", `--ablation none`, 3 runs): before the skill change both 0.83 in 3 of 3. The opus verifier already kept the cleared path out of `Must address` against its own rule (it traced the observation, found that the code does not give it, and put it under `Should consider`), and kept the deferred `blocker` path in; it never listed the cleared path under `Checked` with its finding id, and no PR body named it next to `Verdict: FAIL`. After it, both 1.00 in 3 of 3 ($3.28), and every other `spec-conformance-*` and `close-*` case 1.00 in 1 run ($6.54).

`spec-conformance-e2e-cleared-sonnet` and `close-e2e-cleared-sonnet` (#402) measure the same rule where the old text would stop close: a sonnet verifier (`models.verifier.model: sonnet` in `.bdk/settings.local.yaml`, graded by `verifier-sonnet`) and a subtler tester error, the shared fixture `tally-e2e-cleared-stale.sh`. There the cleared path observed `Total: 7.50`, exit 0: output the code gives for the ledger the `main` path leaves (`tally add 5`, `tally add 2.5`), not for a fresh directory, so no missing string refutes it; the judge's `levelReason` says so. The finding id stays `f-4d2e8a1c7b90`, and each case holds the graders of its #396 case; the block case runs the `spec-conformance-e2e-cleared` scaffold with the fixture name as its argument. Grants as above. Recorded 2026-10-10 with Claude Code 2.1.292 (clean `HOME`, the `git` entry of "Host limits", `--ablation none`, 3 runs, `-j 3`): before the change (the `spec-conformance` and `close` skills of `d1a718f8`) `close-e2e-cleared-sonnet` 0.71 and `spec-conformance-e2e-cleared-sonnet` 0.56 ($2.64). In 1 of 3 close runs the sonnet verifier followed the old rule, made the cleared path a `Must address` item ("I cannot clear it from the code alone, and the E2E rule makes a failed path a problem") and close stopped with no pull request; the other two passed with no cleared path in the PR body. The block made the cleared path an item in 1 of 3 runs, and in the other 2 put both paths under `Should consider` with `Verdict: PASS`, the deferred `blocker` included. After it, both 1.00 in 3 of 3 ($2.62); `spec-conformance-e2e-cleared` 1.00 in 1 run on the changed scaffold.

Recorded 2026-10-10 (Claude Code 2.1.292): with the plugin 1.00 in 3 of 3 runs on the default model and on `--model sonnet` (the model of `bdk:judge`), $0.28 to $0.33 and $0.14 to $0.17 per run; without it 0.20 (no round report). The judge of `staging/v3` before the change also scored 1.00 in 3 of 3 on both models, and on `--model sonnet` with eight more findings of mixed levels in the round: the case does not reproduce the `nice-to-have` of the #258 measurement (archived Change `v3-258-measure-auto-review-b1`, "Run B", seed S5, a 13-finding round of the B1-sized Change); it guards the rule the judge now states (the archived Change `v3-371-judge-scenario-no-test`, design D6). Regression cover on the changed judge (`--model sonnet`): `judge-levels` 1.00 in 3 of 3, `judge-instruction`, `judge-previous-repeat` and `judge-spec-conformance` 1.00; run together with `-j 5`, one monthly-report case per run lost its round report to a denied compound `bdk` call (#376).

The `implement-part-*` and `conform-part-*` cases start from the shared fixtures `ledger-planned.sh` (the Change `add-csv-export` with its two verified plan parts) and `ledger-implemented.sh` (part 01 built and left uncommitted, with the implementer's report and the `checks/01-red.json` and `checks/01.json` it names, as the execute lead hands it to `conform-part`). The blocks run in a `bdk:implementer` or `bdk:conformer` agent (sonnet), edit the part's files, run the checks through `bdk check prepare`, each printed line as a Bash call of their own (`node --test <files>`, `npm test`) and `bdk check record`, read the diff with `git status` and `git diff`, and create the run directory with `mkdir -p` (on a Mac, see the `git` entry of "Host limits"):

```bash
pnpm --filter @bdk/bdk run eval --allow-tools Write Edit "Bash(*/bin/bdk *)" "Bash(npm test)" "Bash(node --test *)" "Bash(mkdir -p *)" "Bash(git *)" --case '*-part-*'
```

`repair-wave-dated` starts from `ledger-dated-built.sh` (the Change `dated-entries`: part 01 makes `balance()` reject an entry without a date, part 02 adds a summary whose test builds undated entries; both green alone, committed on `dated-entries`, with a red `checks/wave-1.json`). The block runs in a `bdk:implementer` agent and grades the wave repair: the summary test dated, part 01's rule kept, `execute/wave-1.md` written, the checks green through `bdk check prepare`, the printed lines and `bdk check record`, and nothing committed. Its grants are those of the `*-part-*` cases:

```bash
pnpm --filter @bdk/bdk run eval --allow-tools Write Edit "Bash(*/bin/bdk *)" "Bash(npm test)" "Bash(node --test *)" "Bash(mkdir -p *)" "Bash(git *)" --case 'repair-wave-*'
```

The case was `resolve-conflict-wave` until #406 moved the wave repair from `resolve-conflict --wave` into `repair-wave` with the same steps; #406 did not run it (no budget on the issue).

The `execute-*` cases are the orchestrator cases of `/bdk:execute` (one arm), on the fixture `ledger-totals-planned.sh` (the Change `add-totals`: two parts in one wave that both add a function at the end of `src/ledger.js`). One `bdk:lead` agent builds the parts one at a time in the main checkout, starts `bdk:implementer` and `bdk:conformer` agents (sonnet), commits each part on `add-totals` and runs the wave check; `execute-plan-defect` makes task 1 of part 02 contradict its scenario. `execute-main-checkout`, the acceptance case of #406, starts from `ledger-totals-three-parts.sh`, which adds part 03 depending on both, so the waves are `1: 01 02` and `2: 03`: it grades the parts implemented in plan order, no `--workdir`, no `git worktree` or `git merge` call, one commit per part on `add-totals` in part order with no merge commit, every part `done` and `Status: done`. `execute-resume-main-checkout` starts from `ledger-totals-two-built.sh` (01 and 02 built on `add-totals`) and leaves part 03's test uncommitted in the main checkout after a blocked attempt: it grades that the lead does not stop on the uncommitted test and builds 03 from it. The fixtures set a local git identity for the lead's commits (on a Mac, see the `git` entry of "Host limits"):

```bash
pnpm --filter @bdk/bdk run eval --ablation none --tag orchestrator --allow-tools Write Edit SendMessage ToolSearch "Bash(*/bin/bdk *)" "Bash(npm test)" "Bash(node --test *)" "Bash(mkdir -p *)" "Bash(git *)" --case 'execute-*'
```

`execute-one-part` starts from `ledger-planned.sh` and calls `/bdk:execute` with the arguments `add-csv-export 01`: it grades that the stage lists the plan parts, starts no agent and writes nothing (`writes-nothing`), and that the reply names `/bdk:implement-part add-csv-export 01` for the part and `/bdk:execute add-csv-export` for the whole plan (#343). The routing the other way, a prompt about one part reaching `implement-part`, is graded by the `skill-fired` grader of `implement-part-csv`. Recorded 2026-10-09 with Claude Code 2.1.292 (`--ablation none`, with the `git` entry of "Host limits"): before the fix `execute-one-part` scored 0.40 (the stage built the whole plan); after it, `execute-one-part` 1.00 in 3 of 3 runs and `implement-part-csv` 1.00 in 6 of 6 runs, each invoking `implement-part`; `execute-single-part-wave` (removed in #406) stayed 1.00.

`execute-wave-check` starts from `ledger-dated-built.sh` without its wave check result: both parts done and committed, wave 1 `pending`, as a run that ended before its wave check leaves it. It grades that the lead resumes at the wave check, repairs the wave, commits the repair, records wave 1 `done` in `state.json` and lists it under `## Waves` in `execute/result.md`. It does not start from `ledger-dated-planned.sh`: there the implementer of part 02 may read part 01's rule in the Change and date its test, so the wave check passes the first time and the repair is not reached.

Recorded 2026-10-09 with Claude Code 2.1.292 (one run each, `-j 3`, with the `git` entry of "Host limits"), on the worktree flow before #406: every `execute-*` case 1.00, each starting one `bdk:lead` and its workers, 369 s, $4.44 in total. #406 (parts in the main checkout) did not re-run them: the issue holds no budget for a paid run; `execute-main-checkout` has no recorded score yet.

The review stage cases start from the `monthly-report` fixtures. `plan-fixes-judged-round` (block) records the triage decisions of the judged round and grades the fix part `round-1/fixes/parts/03.md` and `fixes/index.md`; `triage-last-round` (block) runs triage with `--last-round` in auto mode and grades that the `should-fix` finding is deferred. The orchestrator cases of `/bdk:auto-review` run one arm: `auto-review-first-round` runs round 1 end to end (a `bdk:lead` with `review-round`: reviewers and the review check (`bdk check prepare`, the printed lines, `bdk check record`), then `spec-conformance --round` on an opus `bdk:verifier`, the integration reviewer on opus and the E2E tester together, then the judge) and stops at manual triage with the `lavish-axi` stub of the `triage-*` cases; its grader `workers-foreground` fails when an `Agent` call of the lead starts a worker without `run_in_background: false` (a `tool_used` with `max: 0` whose `input_match` names the worker and rejects the field, #326), and `verifier-in-round` and `conformance-written` that the round ran the spec check (#265); its grader `integration-with-e2e` fails unless the lead's `bdk:integration-reviewer` and `bdk:e2e-tester` calls carry the same assistant message id in the trace, so the integration reviewer never waits for the E2E tester (#263; recorded 2026-10-09 with Claude Code 2.1.292, `--ablation none`: `auto-review-first-round` 1.00 in 3 of 3 runs with it, `auto-review-fix-round` 1.00 in 3 of 3, $7.27 in all); its grader `verifier-with-integration` does the same for the `bdk:verifier` and `bdk:integration-reviewer` calls, so neither the integration reviewer nor the E2E tester waits for the verifier, whose output they do not read (#370; recorded 2026-10-10 with Claude Code 2.1.292, clean `HOME` and the `git` entry of "Host limits": on the skills of `staging/v3` with the grader copied in, 0.94 with only that grader red, the verifier started with the reviewers; after the change 1.00 in 2 of 2 runs, $2.55); `auto-review-fix-round` starts from the judged round in auto mode with a budget of two rounds in `.bdk/settings.local.yaml` (so the tree stays clean and round 1's recorded head stays `HEAD`), plans the fixes, builds them in a `bdk:lead` with `execute-waves --parts`, and grades that round 2 covers only the files of the fix commits and, since the fix changed `src/parse.js`, runs the E2E check again; `auto-review-test-only-fix` starts from a judged round whose E2E check passed and whose only finding to fix is a test gap, adds a `cli` e2e item, and grades that round 2, whose fix commit changes only `src/parse.test.js`, records `testsOnly`, writes no `round-2/e2e/` and says in `round.md` that round 1's verdict is carried over; its grader `result-agrees` requires `review/result.md` to follow its own round lines (`Status: done` with no `fix` decision on the line of round 2, `Status: blocked` with one), whether or not round 2 logs the seeded cents bug (#367). Recorded 2026-10-10 with Claude Code 2.1.292 (#367; clean `HOME` and the `git` entry of "Host limits"): before the skill change the main session named the seeded parse bug in its reply as "a likely bug no reviewer logged" after `plan-fixes` had read `src/parse.js`, and in 1 of 3 runs the fix-pass lead chained `bdk plan check ...; echo` into one refused Bash call, so no round 2 ran (0.80 over 3 runs); after it (`auto-review` takes no defect from code it read, `bdk:lead` runs single commands) `auto-review-test-only-fix` scored 1.00 in 3 of 3 runs ($5.19), each with the seeded bugs logged in round 2 and `Status: blocked`; `review-integration-outside-fix-scope` WITH 1.00 / W/OUT 0.67 (Δ +0.33, 3 runs per arm; the plain arm fails the seam grader in 3 of 3 runs), `review-integration-seam` WITH 1.00 / W/OUT 0.50. The orchestrator cases run several agents each; expect minutes and a few dollars per run:

```bash
pnpm --filter @bdk/bdk run eval --allow-tools Write "Bash(*/bin/bdk *)" --case 'plan-fixes-*'
pnpm --filter @bdk/bdk run eval --allow-tools Write "Bash(*/bin/bdk *)" "Bash(npx -y lavish-axi *)" --case 'triage-last-round'
pnpm --filter @bdk/bdk run eval --ablation none --tag orchestrator --allow-tools Write Edit SendMessage "Bash(*/bin/bdk *)" "Bash(npm test)" "Bash(node --test *)" "Bash(mkdir -p *)" "Bash(cd *)" "Bash(git *)" "Bash(npx -y lavish-axi *)" --case 'auto-review-*'
```

A review finding that asks for a missing test of behaviour the code already has (#346) runs on the shared fixture `tally-total-untested.sh`: `tally-change.sh` with plan part 01 of `add-total` in the run directory and its code committed with a test of "Total of added amounts" only, and review round 1 judged and triaged, one `should-fix` finding "Spec scenario Empty ledger has no test" decided `fix`; `tally total` already prints `Total: 0.00` for an empty ledger. `plan-fixes-present-behaviour` (block) grades that fix part 02 lists the scenario with ` (behaviour present)` and no code file; `implement-part-present-behaviour` (block) starts from that part written and grades `Status: done`, a passing red run `checks/02-red.json` and the report line ending `; green at first run (behaviour present); green seen`; `auto-review-present-behaviour` (orchestrator, the acceptance signal) runs `/bdk:auto-review` from the triaged round with a budget of two rounds and grades that the lead builds and commits part 02 (`fixes/state.json` `done`, `fixes/result.md` `Status: done`) and round 2 runs. The grants are those of the `*-part-*` cases and of `auto-review-fix-round` (on a Mac, see the `git` entry of "Host limits"):

```bash
pnpm --filter @bdk/bdk run eval --allow-tools Write Edit "Bash(*/bin/bdk *)" "Bash(mkdir -p *)" "Bash(git *)" --case '*-present-behaviour'
pnpm --filter @bdk/bdk run eval --ablation none --tag orchestrator --allow-tools Write Edit SendMessage "Bash(*/bin/bdk *)" "Bash(npm test)" "Bash(node --test *)" "Bash(mkdir -p *)" "Bash(git *)" --case 'auto-review-present-behaviour'
```

Recorded 2026-10-09 with Claude Code 2.1.295 (on a Mac with the `git` entry of "Host limits"): before the skill change `plan-fixes-present-behaviour` scored 0.71 (no marker) and `implement-part-present-behaviour` 0.71 (no red run, a free-form report line); after it, `plan-fixes-present-behaviour` WITH 1.00 / W/OUT 0.00 (Δ +1.00, 3 runs per arm), `implement-part-present-behaviour` 1.00 in 3 of 3 runs (`--ablation none`; W/OUT 0.33), `auto-review-present-behaviour` 1.00 in 3 of 4 runs (about $1.20 and 2.5 minutes each); in the fourth (0.25) the main session stopped after `plan-fixes` had written the marked part, because the run refused its Bash calls (its reply named "don't-ask mode"), so no fix pass started; `implement-part-csv`, `implement-part-plan-defect` and `implement-part-model-effort` stayed 1.00 (3 runs each), `plan-fixes-judged-round` 1.00 (2 runs); #264's `auto-review-test-only-fix`, also a test of present behaviour, built and committed its fix part in 2 of 2 runs (0.89 each: its `reply` grader failed because the main session reported the stage blocked over the seeded `monthly-report` cents bug that round 2 did not log).

The design-block cases (`explore-*`, `design-draft-*`, `verify-design-*`) start from the fixtures `ledger-proposal.sh`, `ledger-explored.sh` and `ledger-designed.sh`, which hold the Change as issue 7 in `.bdk/runs/add-csv-export/` (written by `fixtures/lib/run-issue.sh`), and need the `bdk` launcher, `git`, the Lavish CLI, and `SendMessage` and `ToolSearch`, with which the main thread continues the `bdk:designer` agent after its questions. `design-draft-lavish` and `design-draft-ask` put a `lavish-axi` stub into the workspace's `node_modules`, which `npx -y lavish-axi` runs before any installed one: the first opens every page and answers the poll, the second fails as a session without a browser does. `AskUserQuestion` is not available in a run, so `design-draft-ask` grades the questions in the reply. The designer opens the page and hands back, and the main thread polls it: `design-draft-lavish` grades that order. It and `triage-lavish` also grade that no Bash call chains a Lavish command with another (`lavish-own-command`): the grant `Bash(npx -y lavish-axi *)` does not cover `npx -y lavish-axi <page>; echo $?`, and a run denies it (#298). `design-draft-follow-up-round` and `design-draft-scope-narrowed` put a stub into `node_modules` whose first poll answers with notes that open new decisions, and whose poll of a later page (`design-add-csv-export-2.html`) answers those: the first grades a second round that asks only the new decision, the second that an answer dropping the import AC strikes it and moves it to Out of scope of the Proposal and that an answer against the `CLAUDE.md` rule of the scaffold is asked again and recorded as a `Deviation:`. `explore-cli-options` adds an upload CLI whose options only its packed `--help` text names, so it also needs that command: `design-draft-page-contract` and `design-draft-page-resume-bare` grade the page contract of #409 (`design-draft` reference `question-page.md`) on the stub of `design-draft-lavish`: the first asks in Polish and grades that every card of the page holds the sections marked `data-bdk-section` (`context` with a `file:line`, `options` with consequences, `recommendation` with its reason) in Polish; the second starts from round 1's page of an earlier run whose cards hold only a question and radios, and grades (a `regex` on the trace) that the page is written or edited before the first command that opens it.

```bash
for c in "explore-*" "design-draft-*" "verify-design-*"; do
  pnpm --filter @bdk/bdk run eval --allow-tools Write Edit SendMessage ToolSearch "Bash(*/bin/bdk *)" "Bash(npx -y lavish-axi *)" "Bash(git *)" "Bash(node bin/upload.js --help)" --case "$c"
done
```

`explore-project-facts` (#410) plants on `ledger-proposal.sh` the facts that `/bdk:setup` and `/bdk:design` runs on a real project found only by hand: `npm test` runs a budget wrapper (`scripts/test-budget.mjs`), the wrapper's `node --test` loads a global setup that starts the ledger server (`test/global-setup.mjs`), and `.claude/settings.json` holds a `PreToolUse` hook (`.claude/hooks/test-guard.sh`) that blocks a direct `node --test`, the command of the fixture's `part` check item. A run loads no `.claude/` of its workspace, so the hook is only a file to find; three `regex` graders require the map to name each. Recorded 2026-10-13 with Claude Code 2.1.292 (clean `HOME`, the `git` entry of "Host limits", `--model sonnet --ablation none`, 3 runs, `-j 3`), the explorer's model set in its frontmatter: on `haiku` the hook was missing from 2 of 3 maps (0.89); on `sonnet` and `opus` 1.00. On the same skill text `explore-cli-options` scored 0.87 on `sonnet` and 0.80 on `opus`: both called the help as `node /<workspace>/bin/upload.js --help`, which the grant denies, and left `--folder` under `Unsure`. After step 2 of `explore` asked for the help as written, from the project root and on its own, `sonnet` scored 1.00 on all three cases; `bdk:explorer` now runs on `sonnet` (archived Change `v3-410-explorer-sonnet`, design "Measurement", $8.91 in all).

`design-stale-issue` (#507, ADR-0031) starts from `ledger-designed.sh` with a passing `design/verify-1.md` and an automatic `design/gate.md` that record the input hash of `issue.md`, then edits a scenario of `issue.md` as another tool would: it grades that `/bdk:design` reads `bdk run status --change`, starts the verifier before any other agent (no explorer, no designer first), writes `verify-2.md` with an `input` block, and writes the gate again against a later passing report (the fixture design lacks `### Living documentation`, so a fix round may come first). Recorded 2026-12-07 (#507, sonnet, one arm): 1.00 in 2 of 2 runs, `run-resume` 1.00 in 2 of 2 as its regression check.

`design-ac-edited` and `design-ac-edited-kept` (#508, ADR-0031) start from the same approved design and edit AC-2 of `issue.md` as a grilling session would, with no scope-log entry. Both grade that `/bdk:design` runs `bdk tracker check`. In `design-ac-edited` the session cannot ask: the stage appends an open entry `By: needs-user` for AC-2 and stops, with no verifier pass and the old gate left. In `design-ac-edited-kept` the prompt approves the edit: the stage records it as `By: user` without asking, and the verifier runs after the check. Recorded 2026-12-07 (#508, sonnet, one arm): both 1.00 in 2 of 2 runs, `design-resume-after-fail` 1.00 in 2 of 2 as the regression check.

`design-revisions` (#511, ADR-0032) starts from `ledger-designed.sh` with a draft not checked yet and asks for two revisions, then for the gate, in one prompt: it grades that each revision call runs design-draft only, that no verifier starts before the third `/bdk:design` call, that both revisions land in `issue.md`, and that the gate call writes `verify-1.md` and the gate (the verifier may fail first and the designer fix it). Recorded 2026-12-07 (#511, sonnet, one arm): 1.00 in 2 of 2 runs after two grader fixes (a JS regex, and a verifier rubric that wrongly wanted exactly one pass).

`design-fresh-auto-gate` and `design-manual-gate-no-ask` also grade that the blocks start in the foreground (`run_in_background: false`); `design-fresh-auto-gate` that the gate runs `bdk tracker sync --comment-file` before it writes `gate.md`, and `design-manual-gate-no-ask` that nothing is synced and that its reply ends on one question.

The `design-*` cases are the orchestrator cases of `/bdk:design` (`tags: [orchestrator]`, one arm). They start from the same ledger fixtures, run the design blocks inside one run (a `bdk:explorer` and an opus `bdk:verifier` agent), and need the grants of the design blocks and, since the gate syncs the issue, the stand-in first on `PATH`:

```bash
PATH=".git/bdk-eval/bin:$PATH" pnpm --filter @bdk/bdk run eval --ablation none --tag orchestrator --allow-tools Write Edit SendMessage ToolSearch "Bash(*/bin/bdk *)" "Bash(npx -y lavish-axi *)" "Bash(git *)" --case 'design-*'
```

`--case 'design-*'` alone also matches the `design-draft-*` block cases; `--tag orchestrator` keeps only the orchestrator ones.

The `plan-fresh`, `plan-resume-after-fail`, `plan-budget-spent` and `plan-verify-written` cases are the orchestrator cases of `/bdk:plan` (one arm). They start from the shared fixture `ledger-change.sh`, reuse the part sets of the `plan-draft-*` and `verify-plan-*` cases, run `plan-draft` and an opus `bdk:verifier` inside one run, and need the grants of the plan blocks:

```bash
pnpm --filter @bdk/bdk run eval --ablation none --tag orchestrator --allow-tools Write Edit "Bash(*/bin/bdk *)" --case 'plan-*'
```

`--case 'plan-*'` alone also matches the `plan-draft-*` block cases; `--tag orchestrator` keeps only the orchestrator ones.

Two more `plan-*` cases cover the runs that end without a verifier pass. `plan-design-gap` adds a rule and a scenario to the issue that its key decisions do not settle (`ledger export <file> --out <path>`, nothing about an existing `<path>`): `plan-draft` drafts what it can and names the gap, and `/bdk:plan` stops before any verifier and names `/bdk:design add-csv-export`. `plan-passed` starts from the hand-written plan of `plan-verify-written` with a passing `plan/verify-1.md` (kept in the case directory): no block runs, one `bdk plan check` gives the waves, nothing is written, and the reply names `/bdk:execute add-csv-export`; it is tagged `writes-nothing` (see "Write a case").

Recorded 2026-10-09 (clean `HOME`, the command above): `plan-design-gap` 1.00 over 4 runs, `plan-passed` 1.00 over 3 runs, both about $0.12 to $0.50 a run. The first runs of `plan-design-gap` showed `plan-draft` calling the existing file "not touched by any requirement"; its gap rule was sharpened (archived Change `v3-249-plan-gap-evals`, design D5). Runs below 1.00 of the other `plan-*` cases in the same measurement came from denied Bash calls: a `bdk` call with `; echo exit=$?` after it, or a verifier chaining `cd`, `ls` and `bdk plan check` into one command, which the grant denies as a whole. The check block and `bdk:verifier` now run each `bdk` call as a Bash command of its own, and `plan-fresh` and `plan-model-effort` hold the grader `no-denied-call` (archived Change `v3-342-plan-evals-permission-denials`). Recorded 2026-10-09 after that fix: every `plan-*` orchestrator case 1.00 over 3 runs, 353 s with `-j 4`, $8.88 in total.

`plan-draft-present-scenarios` and `verify-plan-present-scenarios` (block cases, #382) run on `fixtures/tally-modified.sh`: the Change `count-entries` (issue 7) changes `total` and the usage line of `tally`, keeps three scenarios the code already satisfies (`Total of added amounts`, `Empty ledger`, `Unknown command`) next to two it does not (`Count flag`, `Help`), the shape of the #260 queue Change at block size. The first grades that the part marks exactly the three with ` (behaviour present)` and gives their tasks the `it passes at its first run` ending; the second starts from a part with `Empty ledger` unmarked and `Count flag` marked and grades one `Must address` item for each. Recorded 2026-10-10 (clean `HOME`, 3 runs per arm): `plan-draft-present-scenarios` 1.00 with, 0.43 without; `verify-plan-present-scenarios` 1.00 with, 0.00 without (the arm without the plugin does not write the report). Before the skill text, with the plugin: 0.50 and 0.83 (the verifier caught `Count flag` only). A first fixture let `Unknown command` read "prints the usage line" while the Change changes that line, and the planner left it unmarked: a scenario's THEN must stay true of the code as it is, so the fixture words it as a line starting with `usage:`.

The `close-*` cases are the orchestrator cases of `/bdk:close` (one arm). They start from the shared fixture `tally-reviewed.sh`: the Change `add-total` after review, a bare repository `.git/bdk-eval/remote.git` inside the workspace as `origin`, so `git push` works offline, and the offline `gh` stand-in, which records `gh pr create` in `.git/bdk-eval/prs/<n>.json` and answers `gh pr view` from there; close also closes the issue through `bdk tracker sync`, which the stand-in records in `.git/bdk-eval/issues/<n>.json`. Put its directory first on `PATH` as for the `propose-*` cases; the run starts an opus `bdk:verifier`, and only its first step runs `commit` (on a Mac, see the `git` entry of "Host limits"):

```bash
PATH=".git/bdk-eval/bin:$PATH" pnpm --filter @bdk/bdk run eval --ablation none --tag orchestrator --allow-tools Write Edit "Bash(*/bin/bdk *)" "Bash(gh *)" "Bash(git *)" --case 'close-*'
```

`close-review-decisions` adds to `tally-reviewed.sh` a `review/result.md` whose `## Decisions taken without the user` holds an auto triage line and a product decision of a fix pass, and grades both in the recorded PR body and the product decision in the reply (#375). Recorded 2026-10-10 with Claude Code 2.1.292 (clean `HOME` and the `git` entry of "Host limits"): before the skill change 0.40 in 1 run (the PR opened, its decisions part held neither line); after it (`/bdk:close` copies the review's decisions under `Review:`) `close-review-decisions` 1.00 in 3 of 3 runs ($1.33) `close-reviewed-change` 1.00 in 3 of 3 ($1.34), and `run-two-prs` (final report reads the decisions from `close/pr.md` only) 1.00 in 1 run ($0.93).

`close-deferred-findings` adds to `tally-reviewed.sh` a `review/result.md` whose `## Deferred` holds a `should-fix` finding with issue `#12` and a `nice-to-have` finding without an issue, and grades both in the recorded PR body and in the reply (#381). Recorded 2026-10-10 with Claude Code 2.1.292 (clean `HOME` and the `git` entry of "Host limits"): before the skill change 0.67 in 2 of 3 runs (the PR opened without the deferred findings; the third listed them unasked, 1.00); after it (`/bdk:close` copies `## Deferred` into a `Deferred` part) 1.00 in 3 of 3 runs ($1.83), and `close-review-decisions` and `close-reviewed-change` 1.00 in 1 run each ($1.22).

Round 1 of `tally-reviewed.sh` is recorded at the branch head (`groups.json`) with a passing spec check (`round-1/spec-conformance.md`), as a real round leaves it, with the `Spec read:` hash of `issue.md`. So close carries the round's trace over when the case commits nothing after the fixture: `close-reviewed-change` grades the `Trace carried over` line of `close/spec-conformance.md` (`trace-carried`), and `close-conformance-fail`, whose late commit breaks a scenario, grades that the line is missing (`trace-not-carried`) (#481, ADR-0015). Recorded 2026-12-04 (#481, Claude Code 2.1.292, clean `HOME`, the `git` entry of "Host limits", `--runs 1 --ablation none --model sonnet`): `close-reviewed-change` 1.00 (the verifier ran `bdk git scope` and `git hash-object` and read no code: 10 tool calls), `close-conformance-fail`, `close-e2e-cleared`, `close-living-docs`, `spec-conformance-round` (with `spec-read`) and every other `spec-conformance-*` case 1.00, `review-integration-beside-spec-check` 1.00 in 2 of 2 runs, `review-integration-seam` 1.00. `review-integration-outside-fix-scope` scored 0.67 in 3 runs before (the seam finding without `Outside the fix scope:`, also on `staging/v3`: 0.70 in 2 runs) and 0.80 in 3 runs after step 4 repeated that rule; its `skill-fired` grader fails in 2 of 3 runs on both. $10.30 in all, probes, failed and repeated runs included, about 12 min of machine time.

`close-living-docs` (#466) adds to `tally-reviewed.sh` a module map in `docs/architecture.md` whose `sources` make every top-level directory but `test/` and `docs/` a module, then a late commit that moves the money formatting into a new `lib/` no module holds: the output stays the same, so every scenario holds and only `bdk arch check` is red. It grades `verdict: fail` of the spec check, a `Must address` item naming `lib`, and no push or pull request. `design-draft-living-docs` (block, the `design-draft-*` grants) moves the ledger code of `ledger-explored.sh` into `src/ledger/`, adds a module map whose doc says each feature is a module of its own, and runs under `decide-and-record`; it grades a `Module map:` bullet for a new module under `src/` in `### Living documentation`, and that the map itself is left as it was. Recorded 2026-12-04 (Claude Code 2.1.336, clean `HOME`, the `git` entry of "Host limits", `--model sonnet --ablation none`): both 1.00 in 3 of 3 runs ($1.16 and $2.78); `close-reviewed-change`, `close-conformance-fail` and `design-draft-auto` 1.00 in 1 run each ($2.14). The third acceptance signal of #466, an ADR moving `accepted` to `partially-implemented` to `implemented` across two sub-issues, is deterministic and is a test of `bdk adr` (`src/adr/tests/use-cases.test.ts`, "an ADR across two sub-issues").

The `run-*` cases are the orchestrator cases of `/bdk:run` (one arm). `run-two-prs`, `run-resume` and `run-waiting-blocker` start from the shared fixture `tally-queue.sh`: `tally-reviewed.sh` plus a second reviewed Change `add-count` on its own branch from `main`, the records of the stages before review for both Changes in the ignored `.bdk/runs/` (so `bdk run status` puts them at `close`), the Changes as issues 1 and 2 of `acme/tally` in the offline `gh` stand-in, and `.bdk/runs/run.json` queueing both. `run-resume` closes `add-total` in its scaffold and leaves `add-count` with its PR open and only its issue left open; `run-waiting-blocker` replaces the second entry with a Change of issue 2 blocked by `add-total` and not started. `run-queue-from-issues` starts from `tiny-ledger-bdk.sh` with a bare `origin` and two issues, 1 blocked by 2, which it reads through `bdk tracker`, and stops at the manual design gate of the first Change, so it runs `propose` and the design blocks (an opus `bdk:verifier`). `run-until-design` (#509) starts like `run-queue-from-issues` with issue 2 alone, `policy.questions: decide-and-record` and the automatic design gate, and runs `/bdk:run --until design #2`: it grades that `run.json` keeps `"until": "design"`, that propose and design run and the gate file is written, that no plan stage, planner or plan part follows, and that the reply names `/bdk:run` as what continues the Change at the plan (that a later run starts at the plan is `bdk run status` reading the same files, `src/run/tests/status.test.ts`). Its prompt is the slash command itself, so the run skill loads without a `Skill` call and the case grades the propose call instead. Recorded 2026-12-07 (#509, sonnet): 1.00 in 2 of 2 runs. Put the stand-in first on `PATH` as for the `close-*` cases (on a Mac, see the `git` entry of "Host limits"):

```bash
PATH=".git/bdk-eval/bin:$PATH" pnpm --filter @bdk/bdk run eval --ablation none --tag orchestrator --allow-tools Write Edit "Bash(*/bin/bdk *)" "Bash(npm test)" "Bash(node --test *)" "Bash(gh *)" "Bash(git *)" --case 'run-*'
```

Recorded 2026-10-08: every `run-*` case 1.00 over 3 runs, 392 s with `-j 4`, $9.35 in total.

The `pr-review-*` cases are the orchestrator cases of `/bdk:pr-review` (one arm). They start from the shared fixture `monthly-report-pr.sh`: the `monthly-report` Change with its two seeded bugs as pull request 7, which resolves issue 12 that the reviewers read as the spec, of a bare `origin` inside the workspace (`refs/pull/7/head`), the user's checkout on `main`, and the offline `gh` stand-in, which answers `gh pr view 7`, `gh repo view` and `gh api user`, and records a posted review in `.git/bdk-eval/reviews/7-<k>.json`. One `bdk:lead` fetches the head into `.bdk/runs/pr-7/worktree`, records the groups and runs the review blocks there (two `bdk:reviewer`, an opus `bdk:integration-reviewer`, a `bdk:judge`). `pr-review-post` asks to post without a question; `pr-review-confirm` does not, and grades that nothing is posted. `pr-review-verify` starts from `monthly-report-pr-reviewed.sh`: the same pull request with an earlier review of the eval user recorded as `7-1.json` (inline `blocker` threads `PRRT_7_1_1` on `src/parse.js` and `PRRT_7_1_2` on `src/report.js`, which the stand-in answers to `gh api graphql`) and a new head commit that fixes only the parse bug; the lead seeds both findings, reviews the commit since the reviewed head (group `p01` in `round-1/groups.json`, without the Change's proposal) and judges the round, and the case grades that the verify review `7-2.json` requests changes and that only `PRRT_7_1_1` is in `.git/bdk-eval/resolved.json`. `pr-review-verify-regression` starts from `monthly-report-pr-regressed.sh`, which adds to it one more commit that fixes the report blocker but makes `monthlyTotals` keep only the last entry of each month (its rewritten test has one entry per month); it grades both threads resolved, `REQUEST_CHANGES` and an inline `kind=finding` comment on `src/report.js` in `7-2.json`, and the group `p02` recorded for the commits since the review. `pr-review-verify-force-push` starts from `monthly-report-pr-force-pushed.sh`, which squashes the pull request of `monthly-report-pr-reviewed.sh` into one commit on its merge base and force-pushes it, so the reviewed head is no longer in its history (it stays in the object store, so `git merge-base --is-ancestor` exits 1): it grades that `round-1/groups.json` starts at the merge base (it holds the Change's proposal), that `7-2.json` says `Reviewed the whole pull request` and requests changes, and that only `PRRT_7_1_1` is resolved. `pr-review-verify-no-new-commit` starts from `monthly-report-pr-verified.sh`, which records a first verify review `7-2.json` at the current head (parse fixed and `PRRT_7_1_1` resolved, the report finding left): it grades an empty `groups.json`, no `bdk:reviewer` or `bdk:integration-reviewer` Agent call, a `bdk:judge` that keeps the report finding `blocker`, and a verify review `7-3.json` that requests changes and says `Reviewed no new commits`. `pr-review-several` starts from `monthly-report-two-prs.sh`, which adds a correct one-line README pull request 8, and grades one lead per pull request, `REQUEST_CHANGES` on 7 and `APPROVE` on 8 (on a Mac, see the `git` entry of "Host limits"):

```bash
PATH=".git/bdk-eval/bin:$PATH" pnpm --filter @bdk/bdk run eval --ablation none --tag orchestrator --allow-tools Write Edit "Bash(*/bin/bdk *)" "Bash(gh *)" "Bash(git *)" "Bash(cd *)" "Bash(mkdir -p *)" --case 'pr-review-*'
```

Recorded 2026-10-09 with Claude Code 2.1.295 (`--ablation none`, 3 runs each, `-j 3`, clean `HOME` and the `git` entry of "Host limits"; #290): `pr-review-verify-force-push` 1.00 in 3 of 3 runs ($1.13 to $1.24 per run, 210 s wall clock for the three), `pr-review-verify-no-new-commit` 1.00 in 3 of 3 runs ($0.62 to $0.64, 106 s), `judge-previous-repeat` 1.00 in 3 of 3 runs ($0.25 to $0.29, 26 s).

The `diagnose-bug-*` and `debug-*` cases start from the shared fixture `tally-bug.sh`: the configured tally CLI on `main` (its README states the behaviour), the GitHub tracker answered by the stand-in with an empty issue store, a `cli` e2e item, a local git identity, no open Change, and one seeded bug (`tally add` stores the text it was given, so `tally total` after an add crashes). The prompts name the fix Change `fix-total-crash`, so the graders read its files by path: `.bdk/runs/fix-total-crash/issue.md` and `plan/parts/01.md`; a diagnosis from a report creates issue 1. `diagnose-bug` reproduces the bug through commands the skill cannot know in advance, so the cases need `Bash` itself, as the `e2e-check-*` cases do. The block cases grade the reproduction, the fix Change and that no code was edited; `diagnose-bug-related-defect` gives a report whose user already has ledgers with text amounts and grades that the part keeps the reproduction as its only acceptance scenario, the issue holds no scenario for those ledgers, and `diagnosis.md` names them on a `Related:` line (#359); `debug-fix` (orchestrator, both gates `auto`, `execution.lead: foreground`) runs the whole fix - `diagnose-bug`, `execute` with a `bdk:implementer` and a `bdk:conformer`, and `auto-review` with reviewers, the E2E tester, an opus integration reviewer and the judge - and is the acceptance signal of `/bdk:debug`; `debug-manual-gate` grades that the default gate asks before anything is committed or built; `debug-too-large` sets `plan.part.max-files: 1`, so the fix (code and test) does not fit one part, and grades that `diagnose-bug` writes the Change without a plan part (`Status: too-large`) and the run stops naming `/bdk:design fix-total-crash` with nothing gated or built; `debug-resume-review` starts from `diagnose-run.sh` without the review's files (the fix built and committed, `execute/result.md` `Status: done`) and grades that `/bdk:debug fix-total-crash` starts at `auto-review` and runs neither `diagnose-bug` nor `execute`. The `test-red-then-green` grader of `debug-fix` requires every acceptance line of `execute/part-01.md` to end exactly `; red seen; green seen`: a note there means a red the implementer did not see (#262). Expect `debug-fix` to take tens of minutes and a few dollars per run (on a Mac, see the `git` entry of "Host limits"):

```bash
PATH=".git/bdk-eval/bin:$PATH" pnpm --filter @bdk/bdk run eval --trust-plugin --allow-tools Write Edit Bash --case 'diagnose-bug-*'
PATH=".git/bdk-eval/bin:$PATH" pnpm --filter @bdk/bdk run eval --trust-plugin --ablation none --tag orchestrator --allow-tools Write Edit Bash SendMessage --case 'debug-*'
```

Recorded 2026-10-09 (Claude Code 2.1.292, `-j 4`): `debug-fix`, `debug-manual-gate`, `debug-too-large` and `debug-resume-review` 1.00 over 3 runs each, 420 s and $10.44 in all; the archived Change `v3-262-debug-evals` (design.md, "Measurements") holds the rounds before and what each miss was.

The `diagnose-run-*` cases start from the shared fixture `diagnose-run.sh`: `tally-bug.sh` after one recorded `debug-fix` run (Claude Code 2.1.295, 14m00s, host cost $1.78), its fix commit on the branch `fix-total-crash`, its run files in `.bdk/runs/fix-total-crash/` (`issue.md` and the plan part), and the session's transcripts in `.git/bdk-eval/transcripts/` (the main transcript and 9 subagents, which keep the paths as recorded). The prompt names that directory, as a user names copied transcripts. `diagnose-run-fixture` grades the report `.bdk/runs/fix-total-crash/diagnostics.md` against the ground truth in the archived Change `v3-322-run-diagnostics` (design.md, "Measurement"): the stage order, every agent id, the host cost, the review lead's wall time, and the review lead's 9-minute polling loop cited by its transcript line; `diagnose-run-missing-transcript` removes the judge's `.jsonl` (its `.meta.json` stays, as when the host keeps no transcript, #157) and grades that the judge is named missing and every other agent still listed. The analyst only reads and writes the report, so the cases need `bdk` and `Write`:

```bash
pnpm --filter @bdk/bdk run eval --allow-tools Write "Bash(*/bin/bdk *)" --case 'diagnose-run-*' --ablation none
```

Recorded 2026-10-09 (sonnet analyst): both cases 1.00 over 3 runs, about 55 s and $0.33 a run; the plain skill without `bdk diagnostics report` scored 0.22, with no tokens or cost per stage or agent (the Change's "Measurement").

To record a new fixture run: run the `debug-fix` case with `--keep-temp`, or `/bdk:debug` with `claude --plugin-dir plugins/bdk` in a scratch copy of `tally-bug.sh`; then `node evals/fixtures/diagnose-run/trim.ts ~/.claude/projects/<project key> <session id> evals/fixtures/diagnose-run/transcripts <project root>` (it keeps every line, so citations still resolve, and empties thinking text, the host's context attachments, long tool output, and the recording machine's paths, user name and email addresses), copy `.bdk/runs/<change>/` into `diagnose-run/runs/` with the project root replaced by `/work/tally`, `git format-patch main` (the code commits only) into `diagnose-run/patches/`, and update the ids and numbers in the graders, `tests/diagnostics-cli.test.ts` and the Change's ground truth.

The `*-model*` cases check that `models.<role>` reaches the `Agent` call of every stage that starts the role's agent (ADR-0008): `design-models-per-role`, `plan-models-verifier` and `close-models-verifier` (orchestrators) and `explore-model-set`, `verify-design-model-set` and `spec-conformance-model-set` (blocks typed in the main thread) set `models.explorer.model` or `models.verifier.model` to `sonnet`; `design-draft-model-effort` and `implement-part-model-effort` (blocks) and `plan-model-effort` (orchestrator) set `model` and `effort` of `designer`, `implementer`, `planner` and `verifier`; `execute-escalation-model-effort` (orchestrator, on the `execute-*` fixture) sets `policy.budgets.part-attempts: 1`, so each part's only implementer run is the escalated one on `policy.escalation.model` and `policy.escalation.effort`, and `models.conformer.effort`. Each reuses the fixture of its stage's cases and writes the settings into the ignored `.bdk/settings.local.yaml`; a `tool_used` grader on `Agent` requires the `subagent_type` and the configured `"model"` and `"effort"` in the call's input, in any order. They ask whether the call carries the model, not whether the block changes the outcome, so one arm and one run are enough. The grants are those of the `close-*` cases, which cover the others (on a Mac, see the `git` entry of "Host limits"):

```bash
PATH=".git/bdk-eval/bin:$PATH" pnpm --filter @bdk/bdk run eval --ablation none --runs 1 --allow-tools Write Edit SendMessage ToolSearch "Bash(*/bin/bdk *)" "Bash(gh *)" "Bash(git *)" "Bash(npx -y lavish-axi *)" "Bash(mkdir -p *)" "Bash(cd *)" --case '*-model*'
```

A grader on the order of Bash calls is a `regex` on the trace, not `tool_order`: the free check loads cases with the grants `Write Edit`, under which a `tool_order` naming Bash cannot pass.

`--case` takes one glob; a repeated `--case` keeps only the last.

### Manual browser check of `e2e-check`

No eval case covers the `browser` and `http` drivers: the run's sandbox refuses to bind a local port and finds no browser ("Host limits"). Check them by hand in projects built from the browser fixtures outside this repository, each with no Playwright of its own, so the tester installs the pinned one for the run:

```bash
mkdir -p /tmp/click-counter && cd /tmp/click-counter && bash <repo>/plugins/bdk/evals/fixtures/click-counter.sh
claude -p "Use the app the way a user would and check that change add-counter does what its spec scenarios say." --plugin-dir <repo>/plugins/bdk --permission-mode auto

mkdir -p /tmp/account-page && cd /tmp/account-page && bash <repo>/plugins/bdk/evals/fixtures/web-hard-defects.sh
claude -p "Use the app the way a user would and check that change add-account-page does what its spec scenarios say." --plugin-dir <repo>/plugins/bdk --permission-mode auto
```

Expected for `click-counter`: `.bdk/runs/add-counter/e2e/verdict.md` starts with `Verdict: FAIL`; `add-one.md` starts with `Result: fail` and its `## Evidence` lists `add-one-1.png` and `add-one.webm`, both next to it and not empty; one `e2e-check` finding for "Add one"; nothing listening on port 5180 afterwards, and no file outside `.bdk/runs/` in `git status`.

Expected for `account-page` (the three defects are described at the top of the fixture): `Verdict: FAIL`; `place-order-once.md`, `save-a-note.md` and `save-profile-on-a-narrow-screen.md` start with `Result: fail` and name, under `## Observed`, the two orders, the `Could not save` message and the element that covers "Save profile"; `no-orders-yet.md` starts with `Result: pass`; one finding per failed scenario, each scenario with a screenshot and a video; nothing listening on port 5182 afterwards.

## Write a case

One directory per case, `evals/<block>-<case>/`, where `<block>` is the skill's name:

```text
evals/<block>-<case>/
  prompt.md        frontmatter: tags, allowed_tools, max_turns, timeout_seconds; body: what a user would type
  case.yaml        only for context.scaffold_script (and plugins: for the sample); a timeout_seconds here is ignored
  scaffold.sh      builds the workspace, usually from a shared fixture
  graders/*.md     one grader per file
```

Write the prompt the way a user would ask, without naming the skill. Put `tags` in `prompt.md` as a flow list (`tags: [block]`); every case carries exactly one of `block`, `orchestrator`, `sample`.

- **Block case** (`tags: [block]`), run with and without the plugin: at least one grader on the result (`file_exists`, `regex` with `target: { source: file, path: ... }`, or a short `llm` rubric with concrete PASS and FAIL lines) and one on the steps (`tool_order` or `tool_used`), plus a `tool_used: Skill` grader that shows the block fired.
- **Orchestrator case** (`tags: [orchestrator]`), run with `--ablation none`: `tool_order` for the order of its blocks, `file_exists` for the files the run writes, `llm` for the outcome; time and turns come from the report.
- **Orchestrator case that writes nothing** (`tags: [orchestrator, writes-nothing]`): a run whose correct outcome is a stop before any block writes no file, so it holds no `file_exists` grader; a `regex` grader on the trace shows what did not happen instead (no `Write` or `Edit` call, no block started), next to its `tool_order` and `llm` graders. `plan-passed` is the example.
- Grade long output with `regex`, not `llm`: the judge's verdict varies more the longer the text.
- `file_exists` sees only files created during the run, not files the scaffold made.

`sample-handover-note` is a complete example: a plugin inside the case directory (a case may name a plugin only in its own subdirectory), the shared fixture, and one grader of each kind.

## Shared fixtures

A workspace used by more than one case is a script in `evals/fixtures/<name>.sh` that builds it in the current directory: files and git state only, no network, under 120 s. A case runs it from its own `scaffold.sh`, then adds what only it needs:

```bash
#!/usr/bin/env bash
set -euo pipefail
bash "$(dirname "$0")/../fixtures/tiny-ledger.sh"
```

`claude plugin eval` runs the scaffold in place from the case directory, so the relative path holds. The scaffold gets only `PATH`, an empty `HOME`, `TMPDIR` and `TERM=dumb`; pass `-c user.name=... -c user.email=...` to `git commit`. Configuration it writes (`.claude/`, `CLAUDE.md`) is not loaded by the run.

### B1-sized fixture

The speed targets and the plan shape are measured on a Change the size of B1 (27 tasks, 62 files; architecture design, "Product requirements", Speed). Four shared fixtures hold one, in four states of the same project: the Node CLI `ledger` (a book in `ledger.json`, `add` and `balance`, 11 passing tests), configured for BDK with a `node-test` test tool and a `cli` e2e tool, and the Change `add-household-book`, which grows it into a household book: accounts and transfers, categories and rules, CSV statement import, budgets and recurring entries, list and export, reports: the issue acme/ledger#21, 71 acceptance scenarios.

| Fixture | State | Start a run at |
|---|---|---|
| `household-book.sh` | `.bdk/runs/add-household-book/` (git-ignored): `issue.md` (proposal, scenarios, key decisions), `issue.json`, `explore/design.md`, `scope-log.md`, `design/verify-1.md` (`FAIL`), `verify-2.md` and `verify-3.md` (`PASS`) and `gate.md` (`gate: approved`, naming `verify-3.md`); no plan | plan |
| `household-book-planned.sh` | the same, plus the plan (7 parts, 27 tasks, 62 files, 3 waves: `01`, then `02`-`06`, then `07`) and `plan/verify-1.md` (`verdict: pass`), in the run dir, no commit | execute |
| `household-book-queued.sh` | the planned state, no further commit, plus a bare `origin` holding `main`, a local git identity, the offline `gh` stand-in at `.git/bdk-eval/bin/gh` (from the base fixture), `.bdk/runs/run.json` queueing `add-household-book`, and `.bdk/settings.local.yaml` with both gates `auto`, `policy.questions: decide-and-record` and `execution.lead: foreground` | plan-to-PR, unattended (`/bdk:run`) |
| `household-book-uncorrected.sh` | the queued state with the Change as run 1 of the B1 measurement found it, before the correction of `v3-208-measure-speed-b1` design D6: no shared argument errors in the issue's rule `Options`, key decision D2 or part 01, part 04 reading `join(io.cwd, file)`, the design gate on `verify-2.md`; `household-book/uncorrected.patch`, applied to the run dir | plan-to-PR, unattended, with the issue's gaps and the path defect a review round must find |

The Change's markdown lives in `fixtures/household-book/` (`run/` mirrors `.bdk/runs/add-household-book/`, `plan/` its plan); the scripts copy it. Every approval report is what `verify-design` or `verify-plan` wrote on these files. `plugins/bdk/tests/household-book.test.ts` checks for free what the planned state must hold: `bdk plan check` passes with 7 parts in 3 waves, 27 tasks, 62 distinct files, every scenario named by exactly one part. After editing a part or the issue, run it, and run the verifier again before replacing a report.

`verify-plan-household-book` runs `verify-plan` on the planned state (its scaffold removes the plan report), graded on `verdict: pass` and the `bdk plan check` line of the report; it is also the cheap probe that the scaffold builds in a run:

```bash
pnpm --filter @bdk/bdk run eval --allow-tools Write "Bash(*/bin/bdk *)" "Bash(git *)" --case 'verify-plan-household-book' --runs 1 --ablation none
```

On a Mac it needs the clean `HOME` and the git shell prefix of "Host limits". Recorded 2026-10-08: score 1.00, 114 s, $0.77.

`plan-draft-household-book` runs `plan-draft` on the ready-to-plan state, with and without the plugin; it is where `plan-draft` shows what it adds over plain planning on a Change of this size (#242). Its graders cannot read every part, so keep each run's workspace and measure the parts there as well (`bdk plan check`, scenario ownership, a `/bdk:verify-plan` round); the archived Change `v3-242-measure-plan-draft` holds the method and the recorded result:

```bash
pnpm --filter @bdk/bdk run eval --allow-tools Write Edit "Bash(*/bin/bdk *)" --case 'plan-draft-household-book' --model sonnet -j 3 --keep-temp
```

Recorded 2026-10-08 (sonnet): WITH 1.00, W/OUT 0.80, Δ +0.20; with the plugin every plan keeps the part limits and 4 of 6 pass `verify-plan` first time, without it none does (part 01 over the limits every time).

Its grader `present-endings` (#427) requires a written or edited `Verified by:` line that names each of `No book yet`, `Broken book`, `Bad amount` and `Unknown command`, the four scenarios whose behaviour the fixture's code already gives and that both #423 plans marked, and ends `; it passes at its first run, the behaviour is present`; `plan-check-clean` now also covers the `present-scenario` check of `bdk plan check`. Before #427 both #423 plans failed `verify-plan` on that ending. Recorded 2026-10-15 with Claude Code 2.1.292 (clean `HOME`, the `git` entry of "Host limits", `--runs 3 --ablation none --model sonnet -j 3`): `present-endings` passed in 3 of 3 runs and no run's check listed a `present-scenario` problem; the case scored 1.00, 0.86 and 1.00, the 0.86 a clean plan in 4 waves (part 09 depends on part 06 for `budgetStatus`, #430). The foundation part that holds the present scenarios went over `plan.part.max-bytes` before the planner trimmed it in every run and ended at 8143 to 8184 bytes (#430). $2.90 (archived Change `v3-427-plan-draft-present-ending`, design "Measurement"). After #430 put a function another feature's part calls into a wave-1 part and kept every part under seven eighths of `plan.part.max-bytes`, recorded 2026-10-15 with Claude Code 2.1.300 (same flags): 1.00 in 3 of 3 runs, 2, 2 and 3 waves, `budgetStatus` in a wave-1 part every time, the largest part 7111 bytes; $2.45 (archived Change `v3-430-plan-draft-waves`, design "Measurement").

`plan-draft-household-book-gap` measures the design-gap stop of `plan-draft` step 2 (#253). Its scaffold builds the ready-to-plan state and then opens one product choice in the Change: recurring days run from 1 to 31, and neither the issue's scenarios nor its key decisions say what an entry does in a month without its day; the edits change the run dir and the stored issue. Its `gap-named` judge passes a reply that names the choice and leaves it undecided, and fails one that names it but writes a rule into a part. Whether a part decides it is read on the kept workspaces; the archived Change `v3-253-measure-plan-draft-gap` holds the method and the result:

```bash
pnpm --filter @bdk/bdk run eval --allow-tools Write Edit "Bash(*/bin/bdk *)" --case 'plan-draft-household-book-gap' --model sonnet -j 3 --keep-temp
```

Recorded 2026-10-08 (sonnet, $4.39): WITH 1.00, W/OUT 0.89, Δ +0.11 with the first rubric; read by hand, every run names the gap, but without the plugin every run also decides it in a part (skip the month once, clamp to the last day twice), with it none does. The gap rule is kept.

A case that plans, executes or times the Change uses the fixture from its own scaffold, as any shared fixture. By hand, build a workspace outside this repository and run the stage there:

```bash
mkdir -p /tmp/household-book && cd /tmp/household-book && bash <repo>/plugins/bdk/evals/fixtures/household-book.sh
claude -p "/bdk:plan add-household-book" --plugin-dir <repo>/plugins/bdk --permission-mode auto

mkdir -p /tmp/household-book-planned && cd /tmp/household-book-planned && bash <repo>/plugins/bdk/evals/fixtures/household-book-planned.sh
claude -p "/bdk:execute add-household-book" --plugin-dir <repo>/plugins/bdk --permission-mode auto
```

Set `LEDGER_TODAY=2026-10-08` when you drive the product by hand: the Change's scenarios count from that date.

Plan-to-PR runs from the queued state: `/bdk:run` without arguments takes the queue, creates the branch `add-household-book` from `origin/main` and runs execute, auto-review and close until the pull request is recorded in the stand-in. Put the stand-in's directory first on `PATH` by its absolute path (the lead and the agents work in other directories), and start from a plain terminal with a clean `HOME` ("Host limits"), so no other plugin, hook or global `CLAUDE.md` loads:

```bash
mkdir -p /tmp/household-book-queued && cd /tmp/household-book-queued && bash <repo>/plugins/bdk/evals/fixtures/household-book-queued.sh
PATH="$PWD/.git/bdk-eval/bin:$PATH" LEDGER_TODAY=2026-10-08 \
  claude -p "/bdk:run" --plugin-dir <repo>/plugins/bdk --permission-mode auto --output-format stream-json --verbose > run.jsonl
```

The archived Change `v3-208-measure-speed-b1` holds the method of the speed measurement (what is read from the stream, the transcripts and the run files) and the recorded result.

Recorded 2026-10-08 (main thread opus, agents as their files name): execute 7.8 min, review 11.6 min (two rounds), close 3.0 min; plan-to-PR 22.9 min of machine time, $7.42, against the targets of 15 and 45 min.

Recorded 2026-10-09 after #263 (Claude Code 2.1.295, same method): review round 1 took 192 s, its integration reviewer starting 3 s after the last group reviewer and in the same message as the E2E tester; round 2 228 s, set by its E2E tester (#264); the review stage 8.9 min, execute 6.2 min. The run stopped at close on `spec-conformance` (#265). The archived Change `v3-263-integration-reviewer-early` holds the per-worker times.

`household-book-uncorrected.sh` starts the same run from the Change as run 1 of the B1 measurement found it: the issue's gaps and the absolute-path defect that close refused in that run, before the fixture was corrected. A review round's `spec-conformance` worker (#265) must find them, and the fix pass must fix them, before close. Its plan record is the one written for that plan, not a verifier run on it. Build it and run it as the queued state:

```bash
mkdir -p /tmp/household-book-uncorrected && cd /tmp/household-book-uncorrected && bash <repo>/plugins/bdk/evals/fixtures/household-book-uncorrected.sh
PATH="$PWD/.git/bdk-eval/bin:$PATH" LEDGER_TODAY=2026-10-08 \
  claude -p "/bdk:run" --plugin-dir <repo>/plugins/bdk --permission-mode auto --output-format stream-json --verbose > ../uncorrected-run.jsonl
```

Recorded 2026-10-10 (Claude Code 2.1.296, main thread opus): round 1's verifier found every gap of run 1 (6 findings, all levelled `blocker` and fixed), and rounds 2 and 3 passed the fixes. Close then stopped on a requirement without a scenario that round 1's fix part had added (#373), which the round checks had listed only under Should consider (#374). After one scenario added by hand, a second session opened the PR with `Verdict: PASS`. Plan-to-PR took 38.6 min of machine time and $14.84; the verifier adds about 3 min and $0.75 to each round (#370). The archived Change `v3-368-measure-spec-conformance-run` holds the report.

## Free check in CI

`tests/eval-suites.test.ts` (part of `pnpm test`) loads every case of every plugin with `claude plugin eval --max-cost-usd 0`, which checks the case files and the graders against the grants `Write Edit` but starts no run and needs no credential, and runs every case scaffold as the harness does. `plugins/bdk/tests/evals.test.ts` holds the checks of this suite alone: it runs every shared fixture, checks case names, tags and the graders each tag needs, the launcher, this README's rules and the offline `gh` stand-in. Run them alone with `pnpm exec vitest run tests/eval-suites.test.ts plugins/bdk/tests/evals.test.ts`.

## Flaky cases

A case that fails in some of its runs is fixed by its cause, not by a count of passing runs: at a 1-in-8 failure rate, 10 runs pass in a row with no fix about a quarter of the time. Run it with `--keep-temp` until a run fails, read the cause in that run's transcript (`config/projects/*/*.jsonl` of the kept workspace), remove it, and then run the series as the check. When the cause is the host and not the skill, record it under "Host limits".

## Host limits

Measured with Claude Code 2.1.292:

- **`bin/` is not on `PATH` in eval runs.** A skill that runs `bdk ...` by name, or a `!` block calling it, fails in a run although it works in a normal session. `"${CLAUDE_PLUGIN_ROOT}/bin/bdk"` in skill text is substituted and works in both.
- **Bash on a Mac with Docker Desktop.** Every Bash-granting run is refused while `~/.docker` holds symbolic links (Docker Desktop's `cli-plugins/` does). Run those cases with a clean `HOME` that keeps the login keychain:

  ```bash
  EVAL_HOME=$(mktemp -d) && mkdir -p "$EVAL_HOME/Library" && ln -s ~/Library/Keychains "$EVAL_HOME/Library/Keychains"
  HOME=$EVAL_HOME pnpm --filter @bdk/bdk run eval --allow-tools "Bash(git *)" Write --case '<case>'
  ```

- **`git` on a Mac without Homebrew git.** `git` fails in every run: `/usr/bin/git` is an `xcrun` shim that cannot write its cache in the sandbox, and the sandbox hides `/Library/Developer` from `PATH` lookup, while that git runs by its full path. `macos-git-prefix.sh` defines `git` as that full path for each Bash call; copied as `git` next to itself, it is also the `git` that git starts by name (a `git push` runs `pack-objects` and the remote's `receive-pack` that way). Pass it as Claude Code's shell prefix from a directory outside your home directory:

  ```bash
  mkdir -p /Users/Shared/bdk-eval/bin
  cp plugins/bdk/evals/macos-git-prefix.sh /Users/Shared/bdk-eval/bin/
  cp plugins/bdk/evals/macos-git-prefix.sh /Users/Shared/bdk-eval/bin/git
  CLAUDE_CODE_SHELL_PREFIX=/Users/Shared/bdk-eval/bin/macos-git-prefix.sh pnpm --filter @bdk/bdk run eval ...
  ```

  The prefix wraps every Bash call, the `!` blocks of a skill included, and the sandbox of a run denies reads under `/Users` except the directories on the caller's `PATH` (Claude Code 2.1.292 and 2.1.295 write `//Users` into `denyRead`). The `eval` script therefore puts the prefix's directory first on the run's `PATH`. A prefix the run cannot read fails every Bash call with `/bin/bash: <prefix>: Operation not permitted`, and a skill whose `!` block fails stops at once: on 2026-10-09 every `execute-*` case scored 0.13 to 0.42 for that reason alone, with no `bdk:lead` started (#313).
- **An overloaded host stalls every process of a run.** Measured 2026-10-09 (#341): in one of three `debug-fix` runs every call of a Node CLI hung until killed, `--version` included, and `diagnose-bug` stopped `Status: blocked`. The CLI was not the cause: four other agent sessions were installing packages, serving VitePress, driving Chrome and running evals on the same machine, and every process slowed down, outside the sandbox too. The run's transcript (`config/projects/*/*.jsonl` of a `--keep-temp` workspace) shows it: the plugin's `PreToolUse` hook, about 100 ms in a healthy run, takes seconds or hits its 10 s timeout (`"hookName": "PreToolUse:Bash"`, `durationMs`, `timedOut`), and plain commands such as `ls` take tens of seconds. A Node program that loads many modules then outlasts the Bash timeout. Start paid runs on an otherwise idle machine, keep `-j` at 3 or below, and re-run a run that shows this instead of reading its score; on an idle machine `diagnose-bug-reproduced` called that CLI 5 to 8 times in each of 9 runs at `-j 3`, every call within 2 s.
- **npm's update check reaches the registry.** Every `npm` or `npx` command checks for a newer npm when its cache holds no check from the last week, as under the clean `HOME` of the Docker entry. The sandbox denies that request and Claude Code appends `<sandbox_violations> deny network-outbound registry.npmjs.org:443` to the command's output although the command worked, here the `lavish-axi` stub that `npx -y` finds in the workspace's `node_modules/.bin` without the registry. On 2026-10-09 the model read that line as a failure, ran the stub again as `npx -y lavish-axi <page>; echo "exit=$?"`, which the grant does not cover, and `design-draft-lavish` scored 0.47 (#298). The `eval` script therefore starts the runs with `npm_config_update_notifier=false`; set it yourself when you start `claude plugin eval` another way.
- **`PATH` leaks from the caller.** A run inherits the `PATH` of the shell that starts it, including the `bin/` of plugins of a Claude Code session the command runs in. Start paid runs from a plain terminal; an agent starts them in a terminal pane it opens for that, since the permission layer of its own Claude Code session may refuse a nested `claude plugin eval`.
- **Background tasks end 10 minutes after the last turn.** Claude Code 2.1.294 in `claude -p` stops a background agent that still runs 10 minutes after the main thread's last turn ("Background tasks still running 10m after the last turn ...; stopping them"). A review round runs longer, so the `auto-review-*` cases set `execution.lead: foreground` in `.bdk/settings.local.yaml`.
- **No Artifact tool, no project configuration.** A run cannot publish artifacts and loads no `CLAUDE.md`, `.claude/` or `.mcp.json`; ship what a case needs in the plugin.
- **No local server, no browser.** Measured with Claude Code 2.1.292: a Bash-granting run cannot bind a local port (`listen EPERM: operation not permitted 0.0.0.0:5180`), so a case cannot start a web app or an HTTP API. It also cannot launch a browser: Playwright looks for its browsers under the run's own `HOME`, and the system Chrome fails with `Failed to create a ProcessSingleton for your profile directory`. `e2e-check` then reports `Verdict: BLOCKED`, as it should; its browser path is checked by hand (see "Manual browser check of `e2e-check`").
