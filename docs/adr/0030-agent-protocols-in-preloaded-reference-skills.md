---
status: accepted
date: 2026-12-04
decision-makers: broneq
enforced-by:
  - plugins/bdk/tests/shared-protocols.test.ts
measured-by:
  - plugins/bdk/evals/implement-part-csv
  - plugins/bdk/evals/conform-part-clean
  - plugins/bdk/evals/execute-wave-check
  - plugins/bdk/evals/judge-levels
  - plugins/bdk/evals/plan-fresh
---

# ADR-0030: The protocols every agent follows live once, in reference skills preloaded into the agents

## Context and Problem Statement

Two protocols were copied into many blocks. The check protocol of [ADR-0011](./0011-checks-only-through-bdk-check.md) (plan, run each printed line "character for character", record) stood in five skills: `implement-part`, `repair-wave`, `conform-part`, `execute-waves` and `review-round`. The command form of [ADR-0024](./0024-commands-alone-under-narrow-grants.md) (each `bdk` call the whole Bash command, no `$` or backtick in free text, files read with Read, Grep and Glob) stood in about twenty skills and agents, because ADR-0024 wrote it "into each block's own skill text ... because a block runs alone and a shared file it must first read is a step it can skip". The copies drifted apart: the same refused check line was `Kind: environment` in one block and `Kind: other` in another, and each slip the evals found (#292, #342, #376, #395) had to be fixed in every copy (assessment #480, W-15). Where should a protocol many blocks share live?

## Decision Drivers

- **Written once:** a fix to a protocol lands in one place, and no copy drifts.
- **Not skippable:** the agent has the protocol in its context without a step it could skip (the reason ADR-0024 gave for the copies).
- **Shorter skills:** a block holds its own job, not the rules every block shares.
- **No machinery for a wording problem** ([ADR-0024](./0024-commands-alone-under-narrow-grants.md)).

## Considered Options

1. **Reference skills preloaded into the agents** with the `skills:` field of the agent file; a main-thread block keeps one compact sentence.
2. **A shared file each block reads first** (`${CLAUDE_PLUGIN_ROOT}/references/*.md`, or a `Skill` call as step 1).
3. **Each skill inlines the shared file at load time** with a `!` command.
4. **Keep the copies** (ADR-0024 as written).

## Decision Outcome

**Chosen option: 1.** Two reference skills hold the protocols, each with `user-invocable: false`:

- `command-rules`: the form of every Bash command of an agent and what a denied command means. Every `bdk` agent preloads it.
- `check-protocol`: the three steps of a check and the commands an agent never runs besides. `bdk:implementer`, `bdk:conformer` and `bdk:lead` preload it, the agents that run the blocks with a check point.

The host injects a preloaded skill whole into the agent's context at its start, so the agent cannot skip it; this answers ADR-0024's reason for the copies wherever a block runs on an agent. A block points to the protocol by name (`` `check-protocol` ``) and keeps only what is its own: the check's id and flags, and how a refused line is reported in its report.

Preloading reaches only agents. A block that can run in the main thread (`triage`, `plan`, `adr`, `e2e-check`, and `judge`, `review-group`, `review-integration` and `comment-audit` when a user types them, which their eval cases do) keeps one compact sentence of the command form; there the user is present, and the full rule is in the agent the block normally runs on. The step 0 that starts a block's agent ([ADR-0023](./0023-agent-block-starts-its-own-agent.md)) and the paragraphs that start a worker stay in each skill: they run in the main thread or name call-specific values, and `agent-run-mode.test.ts` checks each paragraph.

The rest of ADR-0024 stands: the command form itself, narrow grants, and a verifier that returns a denial instead of a verdict.

### Consequences

- ✅ A protocol is fixed in one file; `tests/shared-protocols.test.ts` fails when an agent does not preload `command-rules`, when a skill points to `check-protocol` and its agent does not preload it, and when a skill copies the check protocol again.
- ✅ The skills are shorter by the copies they dropped (`implement-part` -273 words, `repair-wave` -256, `review-round` -216, `conform-part` -155, `execute-waves` -140).
- ❌ An agent carries the preloaded protocols in its context whole (about 630 words for both), so its start context is not smaller than before: `bdk:implementer` on `implement-part` grew by about 375 words, now with the full command form it held only one line of before. What shrinks is the skill text a fix has to touch.
- ❌ Main-thread blocks still hold a compact copy of the command form, so a change to it touches those sentences too.
- 🟡 The pattern rests on the host's `skills:` preload injecting the full skill (Claude Code docs, "Subagents", `skills` field); a host that injected only descriptions would reopen option 2.

## Pros and Cons of the Options

### 1 - Preloaded reference skills

- Good: written once; not skippable on an agent; uses a host feature BDK already relies on for the review agents.
- Bad: does not reach the main thread.

### 2 - A shared file read first

- Good: reaches the main thread too.
- Bad: a step the model can skip, the failure ADR-0024 named.

### 3 - `!` inlining at load time

- Good: written once and not skippable, in the main thread too.
- Bad: each skill needs another grant; the docs do not say whether it runs for a preloaded skill; `disableSkillShellExecution` turns it off.

### 4 - Keep the copies

- Good: no change.
- Bad: drift and repeated fixes, the problem this record solves.

## More Information

Issue #485, found in the assessment #480 (W-15). An opt-in `bdk check run` that runs the planned lines itself cuts the turns of a check point; it came with #491 as a second path of `check-protocol` ([ADR-0045](./0045-opt-in-check-run-in-one-call.md)).
