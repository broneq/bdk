---
status: accepted
date: 2026-12-11
decision-makers: broneq
governs:
  - plugins/bdk/src/check/**
  - plugins/bdk/src/shared/shell/**
  - plugins/bdk/skills/check-protocol/**
enforced-by:
  - plugins/bdk/src/check/tests/run.test.ts
  - plugins/bdk/src/config/tests/domain.test.ts
  - plugins/bdk/tests/check.test.ts
measured-by:
  - plugins/bdk/evals/implement-part-csv-cli
  - plugins/bdk/evals/execute-wave-check-cli
---

# ADR-0045: A user may opt in to `bdk check run`, which runs a check point's lines in one call

## Context and Problem Statement

[ADR-0011](./0011-checks-only-through-bdk-check.md) runs every check point in three steps: `bdk check prepare`, each printed line as its own Bash call of the agent, `bdk check record`. A check point with N lines costs N+2 model turns, and every part pays it at least twice (the red run and the part check), the conformer once more after an edit, each wave and each review round once (#491, found in the assessment #480, W-15). Since [ADR-0043](./0043-parallel-parts-in-one-checkout.md) several parts pay it at the same time. ADR-0011 chose the agent's own call because the transcript then shows the real command and its exit code, and the project's permission rules and hooks see it (#408). Can a project trade that visibility for fewer turns, and who decides?

## Decision Drivers

- **Speed** (goal 1 of v3): fewer turns per check point.
- **The same record:** `checks/<id>.json`, the output files and the round's findings do not depend on who ran the lines, so every reader stays unchanged.
- **The user's permission rules stay the user's:** a committed file of a repository must not widen what runs outside them.
- **No hang:** a line that hangs ends at its timeout, with the processes it started.
- **The blocks stay unchanged** ([ADR-0030](./0030-agent-protocols-in-preloaded-reference-skills.md)): the protocol lives in `check-protocol`.

## Considered Options

1. **`bdk check run`, opt-in by `execution.checks: cli` in the user's own layer only**; the agent picks the path from the configuration its block shows.
2. **The same, settable in any layer**, the committed project file included.
3. **`bdk check prepare` prints one `bdk check run` line instead of the lines** when opted in: two calls per check point, no protocol branch.
4. **Keep ADR-0011 only.**

## Decision Outcome

**Chosen option: 1.** The default stays ADR-0011's.

- **The setting.** `execution.checks` is `agent` (default) or `cli`. Only the global and the local layer may set it: the project layer is a problem of `bdk config check` (`set it only in your own layer`), so `bdk config set execution.checks cli` without `--layer local` is refused. The person whose per-command permission prompts the CLI path skips is the one who opts in.
- **The command.** `bdk check run <run-dir> <id>` takes the flags of `bdk check prepare` and `--round`, refuses with `env/checks-by-agent` (exit 3) unless `execution.checks` is `cli`, writes the plan as `prepare` does, runs each planned line through `/bin/sh -c` from the project root, one after another, with the item's timeout, and records the outcomes through the same code as `bdk check record`: `checks/<id>.json`, the output files with their trailer and the round's findings are byte-identical to the agent path's for the same exit codes and output. It exits 1 on a red verdict.
- **Timeouts and leftovers.** Each line runs in its own process group, killed at the line's timeout, when the line exits (what it left running in the background) and when the CLI is interrupted. The call as a whole stays inside the Bash tool's cap: the lines share a budget of the cap (`BASH_MAX_TIMEOUT_MS`, 600 s by default) less 10 s, a line gets at most what is left of it, and a line with nothing left is `not-run`; the output names each line the budget ended.
- **The protocol.** `check-protocol` reads `execution.checks` from the configuration every block with a check point already shows (`bdk config show`, [ADR-0008](./0008-configuration-layers-required.md)) and takes either the three steps or one `bdk check run` call with the block's prepare flags and its record flags. It falls back to the three steps on `env/checks-by-agent`, on a call the Bash tool ended at its timeout, and on a line the budget ended.

### Consequences

- ✅ A check point costs one Bash call instead of N+2, and the reader of its result (the agent, a resumed caller, the round summary) sees the same record. Measured on two one-line check points per run (`implement-part-csv-cli`, `execute-wave-check-cli`, 3 runs each, sonnet): model turns -20% and -13%, wall time -23% and -28%, every grader still met.
- ✅ A hanging line and what it started are killed by BDK, which the agent path leaves to the test runner (ADR-0011, the third ❌; #541, item 3).
- ✅ A cloned repository cannot opt its users in: the committed file cannot hold the key.
- ❌ The transcript shows `bdk check run`, not the command; a slow run is told apart by the output files and `checks/<id>.json` (#408 is back for whoever opts in).
- ❌ The project's permission rules and `PreToolUse` hooks do not see the configured commands: the `bdk *` grant runs them. A hook that allows only a wrapper is bypassed for the user who opted in.
- ❌ The lines of a call share one Bash cap; a check point whose lines take longer in sum falls back to the three steps and runs again. Keep such suites at `review`, or keep the default.
- 🟡 The agent passes the largest timeout its Bash tool takes; a project that raised `BASH_MAX_TIMEOUT_MS` relies on the agent knowing it, else the tool ends the call and the protocol falls back.

## Pros and Cons of the Options

### 1 - `bdk check run`, user layers only

- Good: one call per check point; same record; the trade is made by the person it affects.
- Bad: a second path in `check-protocol`; a team that wants it everywhere sets it per machine.

### 2 - Any layer

- Good: one line in the team's file opts every member in.
- Bad: a committed file switches off every member's per-command permission check for the project's configured commands; loosening option 1 to this later breaks nothing, the reverse would.

### 3 - `prepare` prints a `bdk check run` line

- Good: no branch in the protocol.
- Bad: two calls per check point instead of one, and the reason to choose it, the agent not knowing the setting, does not hold: every block with a check point shows the configuration.

### 4 - ADR-0011 only

- Good: one path, the real command always visible.
- Bad: N+2 turns per check point for everyone, also where the user accepts the trade.

## More Information

Issue #491. Amends [ADR-0011](./0011-checks-only-through-bdk-check.md), whose decision stays the default; its option 2 was the `bdk check run` of #183 that #408 removed, here back behind the opt-in with its shell boundary (`src/shared/shell/`). The measurement is in `plugins/bdk/evals/README.md` ("`execution.checks: cli`").
