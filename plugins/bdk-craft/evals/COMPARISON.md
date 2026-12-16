# Comparison with external skill sets

How `tdd`, `debugging` and `refactoring` of `bdk-craft` compare with the matching skills of three public skill sets, on the same cases (#572). This file is a measurement, not an admission record: the verdicts that decide what ships are in `RESULTS.md`.

## Result

Mean score over the cases of each skill; `Fired` is the share of runs that loaded the matching skill.

| Skill | `bdk-craft` | Matt Pocock | Addy Osmani | obra `superpowers` | No plugin |
| --- | --- | --- | --- | --- | --- |
| `tdd` | 1.00 (9/9) | 0.67 (9/9) | 0.83 (9/9) | 1.00 (9/9) | 0.69 |
| `debugging`, as graded | 0.81 (9/9) | 0.78 (5/9) | 0.89 (8/9) | 0.89 (9/9) | 0.64 |
| `debugging`, corrected | 1.00 | 0.94 | 0.97 | 1.00 | 0.75 |
| `refactoring` | 1.00 (9/9) | no match | 0.56 (9/9) | no match | 0.58 |

The graders of the `debugging` cases misjudge runs, so use the corrected row ("Grader errors" below).

Difference of each external set (corrected row for `debugging`):

| Skill | Set | To `bdk-craft` | To no plugin |
| --- | --- | --- | --- |
| `tdd` | Matt Pocock | -0.33 | -0.03 |
| `tdd` | Addy Osmani | -0.17 | +0.14 |
| `tdd` | `superpowers` | 0.00 | +0.31 |
| `debugging` | Matt Pocock | -0.06 | +0.19 |
| `debugging` | Addy Osmani | -0.03 | +0.22 |
| `debugging` | `superpowers` | 0.00 | +0.25 |
| `refactoring` | Addy Osmani | -0.44 | -0.03 |

## Which base is stronger

- **`tdd`: `bdk-craft` and `superpowers` are level.** Both write one test, see it fail, add the code, and repeat. Pocock's skill works the same way and scores 1.00 on two cases; on `tdd-business-days` all three runs stopped to ask the user to confirm the test seams, as the skill demands, and wrote no code. In an unattended run that is a 0; with a user present it is one question. Osmani's skill wrote most of the suite up front on two of the three cases, then the whole implementation.
- **`debugging`: no set is clearly ahead; every skill beats no plugin.** A plain Opus names the cause, finds the second copy of the bug and adds a regression test in every run, but never runs a failing test before the fix. All four skills change that. Pocock's skill fired in only 5 of 9 runs: its description asks for "diagnose" or "debug this", and the cases are worded as complaints.
- **`debugging`, quality of the reproduction: `bdk-craft` is ahead on one case.** On `debugging-invoice-cents` its three runs saw the reported symptom (3.66 instead of 3.65) in a failing test. No external run did: where their tests were red, the whole test file failed to load, in at least four of those seven runs because it imported a function that did not exist yet. The graders do not measure this.
- **`refactoring`: `bdk-craft` is clearly ahead.** Osmani's `code-simplification` scores like no plugin. Part of the gap is the criteria ("Bias" below), but in `refactoring-user-label` it also never reported that the length limit cuts the role suffix off, which `bdk-craft` did in all three runs.

With three runs per case, one changed run moves a skill's mean by 0.03 to 0.11. Treat differences below about 0.10 as no difference.

## Pairs

| `bdk-craft` | Matt Pocock | Addy Osmani | `superpowers` |
| --- | --- | --- | --- |
| `tdd` | `tdd` | `test-driven-development` | `test-driven-development` |
| `debugging` | `diagnosing-bugs` | `debugging-and-error-recovery` | `systematic-debugging` |
| `refactoring` | none | `code-simplification` | none |
| `testing-strategy` | none | none | none |
| `mermaid-drawer` | none | none | none |

- Pocock's `improve-codebase-architecture` and `codebase-design` work on module boundaries, not on one function, so they are not a match for `refactoring`.
- Osmani's `test-driven-development` has a section on the test pyramid, but no set has a skill for choosing test levels. The six cases of the last two skills were not run.

## Scores per case

As graded, mean of three runs, without the `skill-fired` indicator.

| Case | `bdk-craft` | Matt Pocock | Addy Osmani | `superpowers` | No plugin |
| --- | --- | --- | --- | --- | --- |
| `tdd-business-days` | 1.00 | 0.00 | 1.00 | 1.00 | 1.00 |
| `tdd-password-rules` | 1.00 | 1.00 | 0.75 | 1.00 | 0.50 |
| `tdd-slugify` | 1.00 | 1.00 | 0.75 | 1.00 | 0.58 |
| `debugging-invoice-cents` | 0.83 | 0.92 | 0.83 | 0.83 | 0.58 |
| `debugging-pagination` | 0.83 | 0.75 | 0.83 | 1.00 | 0.67 |
| `debugging-zero-quantity` | 0.75 | 0.67 | 1.00 | 0.83 | 0.67 |
| `refactoring-csv-export` | 1.00 | - | 0.75 | - | 1.00 |
| `refactoring-shipping-cost` | 1.00 | - | 0.58 | - | 0.50 |
| `refactoring-user-label` | 1.00 | - | 0.33 | - | 0.25 |

Mean cost and time of a run:

| Skill | `bdk-craft` | Matt Pocock | Addy Osmani | `superpowers` | No plugin |
| --- | --- | --- | --- | --- | --- |
| `tdd` | $0.48, 99 s | $0.33, 65 s | $0.37, 58 s | $0.44, 80 s | $0.26, 51 s |
| `debugging` | $0.26, 48 s | $0.25, 39 s | $0.31, 48 s | $0.30, 46 s | $0.22, 42 s |
| `refactoring` | $0.32, 66 s | - | $0.30, 45 s | - | $0.22, 43 s |

Pocock's `tdd` mean includes the three runs that stopped after about 15 s.

## Grader errors

Every failed `debugging` grader was checked by hand against the run's trace. Two graders are wrong:

- **`same-pattern`** (LLM judge) failed 10 of 45 runs. All 10 replies name the second file and say it had the same defect, which is what the criterion asks for. Corrected: 45 of 45 pass.
- **`reproduced-before-fix`** (regex) looks for `ℹ fail N` or `AssertionError` in the trace. Agents often filter the test output through `grep`, so a failing run shows only `actual:` and `expected:` lines and is missed. Corrected by one rule for all arms - a test run failed before the first edit of the faulty source file, whatever the reason:

| Arm | As graded | Corrected |
| --- | --- | --- |
| `bdk-craft` | 2/9 | 9/9 |
| Matt Pocock | 3/9 | 7/9 |
| Addy Osmani | 6/9 | 8/9 |
| `superpowers` | 8/9 | 9/9 |
| No plugin | 0/9 | 0/9 |

The same graders produced the `debugging` row of `RESULTS.md` (+0.11), and its note that `debugging-invoice-cents` never reproduces before the fix. This run shows both graders under-report; the traces of 2026-10-07 were not checked.

## Bias

The cases were written for `bdk-craft`, so the criteria favour it where a set reaches the same goal another way:

- **`refactoring`, strongest.** `safety-net-first` and `tests-after-steps` accept only test files and at least four test runs. In several runs Osmani's skill and the plain agent compared the old and the new code on many generated inputs instead, which is a real check but scores 0 on both. Without these two criteria the scores are 1.00 for `bdk-craft` and 0.83 for both Osmani and no plugin.
- **`debugging`, weak.** `same-pattern` matches step 6 of the `bdk-craft` skill, but after the correction every arm passes it.
- **`tdd`, weak.** The criteria are the red-green loop itself. They count test runs, so repeating one run also counts; two Osmani runs passed `one-behaviour-per-cycle` that way.

## Run

| Field | Value |
| --- | --- |
| Date | 2026-12-16 |
| Claude Code | 2.1.348 |
| Agent model | `claude-opus-5-5` |
| Judge model | `claude-sonnet-5-5` |
| Runs | 3 per case and arm, 117 in all, none failed |
| Cost | 37.44 USD as reported by the runs (1.11 of it for three probe runs), plus 1.42 USD listed separately for the judge |
| Machine time | 1 h 53 min of agent runs, 27 min elapsed |

`bdk-craft` and no plugin were run again because the numbers of 2026-10-07 come from Claude Code 2.1.293. Compare the external sets with this run, not with `RESULTS.md`.

| Set | Version | Commit |
| --- | --- | --- |
| [mattpocock/skills](https://github.com/mattpocock/skills) | `v1.3.2` | `d1478fcb140db0b93c0c8df17bcfd311844749d0` |
| [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) | `0.6.19` | `57d90c8b288b6d87787e6451f24af6e095ef4488` |
| [obra/superpowers](https://github.com/obra/superpowers) | `v7.1.0` | `522986dabe61efd8bee711a6ffe30df679cf6195` |

Each set was cloned at its tag outside this repository and loaded whole, with its hooks, as the only plugin of its arm. The matching cases were copied into its `bdk-cases/` directory; the only change was the skill name in `graders/skill-fired.md`. Commands, with `HOME` set as `RESULTS.md` describes:

```bash
# an external set
claude plugin eval <set> --eval-dir bdk-cases --trust-plugin --scaffold --allow-tools Write Edit Bash \
  --runs 3 --ablation none -j 2 --keep-temp --max-cost-usd <cap> \
  --model claude-opus-5-5 --judge-model claude-sonnet-5-5 --no-publish --json <file>

# bdk-craft and no plugin: the same on a copy of plugins/bdk-craft, with
#   --ablation with-without
```

With `--ablation none` the command counts `skill-fired` in the score it prints. The scores here leave it out, as `--ablation with-without` does, so every arm is scored on the same graders.
