---
name: show-summary
description: 'Opens the summary page of a stage of a BDK Change - one offline HTML file the bdk CLI renders from the run files: for a design, the intent, the decisions taken without the user, the risks, the criteria, decisions, living documentation, split and scenarios; for a plan, the TL;DR, risks and choices, file tree, patterns, waves and the coverage heatmap, then the parts; for a review, what is still open, the rounds and every finding by level and decision. Use when asked to show, open or see the summary, overview or diagram of a designed, planned or reviewed Change, before deciding whether to run /bdk:plan, /bdk:execute or /bdk:close.'
argument-hint: "[change-name] [design|plan|review]"
allowed-tools: Bash(${CLAUDE_PLUGIN_ROOT}/bin/bdk *) Bash(open *) Bash(xdg-open *) Glob
---

Arguments: $ARGUMENTS

# Show summary

You open a page the CLI renders; you never write, summarise or judge the design, the plan or the review yourself, and you change no run file. Run every command as the whole Bash command, nothing before or after it: no `cd`, `;`, `&&`, `|` or `echo`.

## 1. Find the Change and the stage

The arguments hold at most a Change name and a stage, `design`, `plan` or `review`.

The Change is the argument that names a directory `.bdk/runs/<argument>/`. Without one, Glob the run files of the stage and take the only Change other than `pr-<N>` that has them: `.bdk/runs/*/review/round-*/findings.jsonl` for `review`, `.bdk/runs/*/plan/parts/*.md` for `plan` or no stage, `.bdk/runs/*/design/verify-*.md` for `design`. With none, say that no Change has one and name the stage that writes it (`/bdk:design #<issue>`, `/bdk:plan #<issue>`, `/bdk:auto-review <change>`), and stop; with several, name them, ask which one to show, and stop.

Without a stage, take the latest stage the Change has reached: `review` when `.bdk/runs/<change>/review/round-1/` exists, `plan` when `plan/parts/` holds a part, else `design`.

Done when you hold the Change and the stage.

## 2. Render the page

Run `"${CLAUDE_PLUGIN_ROOT}/bin/bdk" report html <change> --stage <stage>`. It writes `.bdk/runs/<change>/<stage>/summary.html` again from the run files, so the page is always current, and prints `page: <path>` and the facts of the first screen.

Exit 3 names what is missing (no Change, no `issue.md`, no design, no plan part, no review round): pass its message and hint on, and stop.

Done when the command printed `page:`.

## 3. Open it

Open the page in the browser: `open <path>` on macOS, `xdg-open <path>` on Linux, the path as printed. When the call is denied or fails, or on another system, give the user the path to open instead; that is no error.

## 4. Report

Reply in at most five lines, from the lines the command printed:

1. `Summary of <change>: <path>` and whether it opened.
2. The counts in one line: the `design:` line, the `plan:` and `files:` lines, or the `review:` and `round` lines.
3. The checks in one line: `verification:` and, for a plan, `coverage:`; for a review `e2e:` and `result:`.
4. For a design or a plan, `Published: <the comment URL>` or `Not published yet`; for a review, the `close:` line.
5. The next step, by the stage:
   - design: `Next: /bdk:plan <change>` when the verification passed, the design is published and nothing waits for the user; otherwise `/bdk:design <change>`, which continues the design.
   - plan: `Next: /bdk:execute <change>` when the verification passed and the plan is published; otherwise `/bdk:plan <change>`, which continues the plan.
   - review: `Next: /bdk:close <change>` when the command printed `close: ready`; otherwise `/bdk:auto-review <change>`, which continues the review.

   To comment on the page, the user can open it with Lavish.

Nothing else: the page holds the details.
