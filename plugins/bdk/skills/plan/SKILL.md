---
name: plan
description: 'Runs the plan stage of a BDK Change, from its name or straight from a tracker issue - opens the Change with intake, drafts the plan parts, checks them and verifies them until a report passes or the verifier budget is spent. Stops on missing acceptance criteria or a gap of the design. Resumes from the run files. Use when an issue with acceptance criteria, or a designed Change, needs a plan, when asked to "plan" a Change or issue #N.'
argument-hint: "[change-name | #<issue> | <issue URL>]"
allowed-tools: Bash(${CLAUDE_PLUGIN_ROOT}/bin/bdk *) Read Glob Grep Agent SendMessage ToolSearch
---

Current BDK configuration of this project:

!`"${CLAUDE_PLUGIN_ROOT}/bin/bdk" config show`

Arguments: $ARGUMENTS

# Plan

You compose the plan blocks; you never do a block's work. Do not write, fix or check a plan part yourself, and write no file: the blocks do that. Never commit, create a branch or start the execute stage.

The blocks:

- **intake**: start an agent with the Agent tool in the foreground (`run_in_background: false`), `subagent_type: "bdk:intake"`, prompt `Run the skill bdk:intake with the arguments: <issue reference>`, `model` set to `models.intake.model` and `effort` set to `models.intake.effort`, each only when the configuration above sets it. It opens the Change: `source/issue.md` with the issue word for word, and `issue.md` with the issue's acceptance criteria verbatim as `AC-<n>` and its implementation hints and inputs under `### Binding for the plan`. Its reply names the Change (`Change: <change>`) and its AC.
- **plan-draft**: start an agent with the Agent tool in the foreground (`run_in_background: false`), `subagent_type: "bdk:planner"`, prompt `Run the skill bdk:plan-draft with the arguments: <change>`, `model` set to `models.planner.model` and `effort` set to `models.planner.effort`, each only when the configuration above sets it. Start a new planner each time this block runs. It writes the parts `.bdk/runs/<change>/plan/parts/NN.md`, or fixes them when the last report failed, and runs `bdk plan check` itself.
- **check**: run `"${CLAUDE_PLUGIN_ROOT}/bin/bdk" plan check .bdk/runs/<change>/plan/parts --issue .bdk/runs/<change>/issue.md` as the whole Bash command: nothing before or after it, no `cd`, `;`, `&&`, `|` or `echo`. The permission rule allows `bdk` only on its own, so a compound call can be denied and a denied call stops the stage; the exit code comes back in the tool result anyway. It prints the waves, and the problems under `problems:` with exit 1; exit 3 is an environment problem.
- **verify-plan**: start an agent with the Agent tool in the foreground (`run_in_background: false`), `subagent_type: "bdk:verifier"`, prompt `Run the skill bdk:verify-plan for the Change <change>.`, `model` set to `models.verifier.model` and `effort` set to `models.verifier.effort`, each only when the configuration above sets it. It writes the next `.bdk/runs/<change>/plan/verify-N.md` and returns its verdict. Keep the agent ID it returns.

Before each block, tell the user in one line which block runs and which file it writes, e.g. `Opening the Change from #42: bdk:intake writes .bdk/runs/42-csv-export/issue.md`, `Drafting the plan: bdk:planner writes .bdk/runs/add-csv-export/plan/parts/`, `Checking the plan: bdk:verifier writes .bdk/runs/add-csv-export/plan/verify-1.md`.

## 1. Check the configuration and the Change

When the block above says `BDK not configured: run /bdk:setup` or that the configuration is invalid, stop: run no block and reply with that line. Otherwise note `policy.budgets.verifier` (3 when absent).

The argument names the Change when `.bdk/runs/<argument>/` exists. An issue reference (`#42`, `42`, `owner/repo#42`, an issue URL) is a Change to open from that issue: run **intake** with it, and take the Change its reply names; when it stops, pass its reply on and stop. Without an argument, take the only directory under `.bdk/runs/` other than `pr-<N>/` holding an `issue.md`. With none or several, name what you found, ask which Change or issue to plan, and stop.

Run `"${CLAUDE_PLUGIN_ROOT}/bin/bdk" run status <change>`. Each file it names on a `stale:` line was written against an input that changed since (an edit of `issue.md` or of a part, by hand or by another tool) and counts as missing (ADR-0031). When it names the step `stale-after-execute`, stop: run no block, quote its reason, and say that a plan changed after a committed part needs the branch reverted or a new Change.

A Change either runs a design first or comes straight to the plan (ADR-0038). Stop, run no block, and name the stage to run first when:

- `.bdk/runs/<change>/issue.md` is missing, or has no `## Proposal`: `/bdk:plan #<issue>` or `/bdk:design #<issue>` opens it from its issue, `/bdk:design "<intent>"` from an intent;
- no design was started (no `## Acceptance scenarios`, no `## Key decisions`, no design report and no gate) and `### Acceptance` under `## Proposal` holds no `AC-<n>` that is not struck: the issue states no acceptance criteria, and a plan needs them. Name `/bdk:design <change>`, which grills them with the user (ADR-0040);
- a design was started and is not finished (`/bdk:design <change>`): `issue.md` holds `## Acceptance scenarios` but no `## Key decisions`; `issue.md` holds `## Key decisions` and there is neither a design report nor `design/gate.md` (or `debug/gate.md`); or the last design report `.bdk/runs/<change>/design/verify-N.md` (highest N) exists and its frontmatter does not say `verdict: pass`;
- the status names a file under `design/` (or `debug/gate.md`) as stale: the design changed after it was verified or approved.

A Change without a design (no `## Acceptance scenarios`, no `## Key decisions`, no design report and no gate) is planned from its acceptance criteria, as the issue states them, with no question asked: its parts own its `AC-<n>` and follow its `### Binding for the plan`, and `verify-plan` checks them against the source, since no design verifier did. An approved design without a design report is a sub-issue's (its `design/gate.md` names a `parent`) or a bug fix's (`debug/gate.md`): plan it. When `design/split.json` exists, the Change was split into sub-issues: run no block, and name for each key of that file `/bdk:plan <change>-<key>` (`design: none`) or `/bdk:design <change>-<key>` (`design: full`, a sub-issue with a design of its own).

Done when you hold the Change name and the budget, and the Change has a finished design or none.

## 2. Find where to start

Glob `.bdk/runs/<change>/plan/parts/*.md` and `.bdk/runs/<change>/plan/verify-*.md`. The last report is `verify-N.md` with the highest N; read its frontmatter. Take the first row that matches:

| # | Files | Start at |
|---|---|---|
| 1 | no part | step 3 |
| 2 | parts, no report, or the last report is stale | step 4: the edited parts are checked and verified before any draft runs |
| 3 | the last report says `verdict: fail` | step 5, starting with the fix |
| 4 | the last report says `verdict: pass` | nothing to run: go to step 6 and report the passed plan |

A step whose current file exists never runs again; a stale one runs again. Done when you know the row.

## 3. Draft

Run **plan-draft** with `<change>`. Read its reply:

- It names a gap of the design (a choice that changes what the product does, which the issue's scenarios and key decisions leave open): stop here, before any verification. Quote each gap, and name `/bdk:design <change>` to answer it and `/bdk:plan <change>` to plan again afterwards. A plan without that part would pass verification and miss the behaviour.
- It stops on a configuration or environment problem: pass it on and stop.

Done when the parts exist and no gap is named.

## 4. Check

Run **check**.

- Exit 0: keep its `waves:` lines for the report and go on.
- Exit 1, the first time in this step: run **plan-draft** with `<change>`; it fixes what the check lists. Then check again.
- Exit 1 after that: stop before the verifier. List the problems and say that the limits are `plan.part.*` in the configuration.
- Exit 3: pass the message on and stop.

Done when the check exits 0.

## 5. Verify within the budget

Count the verifier passes you start in this run; at most `policy.budgets.verifier`.

1. When the last report is current and says `verdict: fail` (row 3, or a failed pass of this loop): run **plan-draft** with `<change>`; it fixes the report's `Must address` items. When its reply names a gap of the design, stop as in step 3. Then run step 4 and come back.
2. Verify: the first pass of this run starts the **verify-plan** agent. A later pass continues the same agent with `SendMessage` (load it first with `ToolSearch` query `select:SendMessage` when it is listed only by name): `Verify the plan of <change> again: plan-draft fixed it.` Without the agent's ID or the tool, start a new **verify-plan** agent instead; the report numbers and open IDs come from the files either way.
3. Tell the user the verdict and the report path. When the agent returns no verdict (a command it needs was denied or failed, and it wrote no report), stop: run no further block, and pass its message on.
4. `verdict: pass`: go to step 6. `verdict: fail` with budget left: back to 1. `verdict: fail` with the budget spent: stop, and run no further **plan-draft**. Report the last report's path, its open `Must address` IDs, and that `/bdk:plan <change>` continues with a new budget.

Done when the last report passes, or you stopped on a spent budget.

## 6. Report

Reply in a few lines:

- the part files, from Glob;
- the waves and their number, from the last check (row 4: run **check** once for them);
- the last verdict with its report path, and the verifier passes used of the budget;
- the choices `plan-draft` named as made inside the design's frame;
- the wishes `plan-draft` named as outside the acceptance criteria, and that `/bdk:design <change>` takes them in when the user wants them;
- after a passing report, the next stage: `/bdk:execute <change>`.

End your turn there; the plan stays uncommitted for review.
