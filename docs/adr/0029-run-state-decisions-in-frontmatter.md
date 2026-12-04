---
status: accepted
date: 2026-12-04
decision-makers: broneq
enforced-by:
  - plugins/bdk/src/run/tests/status.test.ts
  - plugins/bdk/tests/run-templates.test.ts
measured-by:
  - plugins/bdk/evals/run-resume
  - plugins/bdk/evals/close-reviewed-change
  - plugins/bdk/evals/close-conformance-fail
---

# ADR-0029: Gate files and verifier reports carry their decision in a YAML frontmatter

## Context and Problem Statement

`bdk run status` derives the open stage of a Change from the files its skills write. Two of its inputs are written by agents: the gate files (`design/gate.md`, `debug/gate.md`) and the verifier reports (`design/verify-N.md`, `plan/verify-N.md`, `close/spec-conformance.md`). Until #483 it read them with loose regexes over Markdown lines (`Gate: approved`, `Verdict: PASS`, Markdown marks aside), and a file it could not read counted as "not approved" or "does not pass". A skill reworded so that its agent writes the line differently silently sent `/bdk:run` back to an earlier stage, with no failing test (assessment #480, W-17). How should the CLI read the decision an agent wrote?

## Decision Drivers

- **No silent misread:** a file the CLI cannot read is an error that names the file, never a quiet "no".
- **One contract, tested:** the format the skills tell an agent to write is the format the CLI reads, and a test fails when they part.
- **Cheap for agents:** writing the decision costs no extra tool call and no new permission.
- **One source of truth:** the decision lives in one place, next to the evidence for it.

## Considered Options

1. **YAML frontmatter**, parsed by the shared frontmatter reader and checked by a strict zod schema: `verdict: pass|fail` (and `closed: [IDs]`) for a verifier report; `gate: approved`, `by`, and `report`, `scope_log`, `parent` or `diagnosis` for a gate file.
2. **A strict first line** (`Verdict: PASS` exactly) with an error on anything else, plus a test over the skill templates.
3. **A `bdk run mark` command** that records gate and verdict in `state.json`, read by `status` instead of the files.

## Decision Outcome

**Chosen option: 1.** The decision is structured data checked against a schema, in the file that holds its evidence. `bdk run status` stops with `env/invalid-run-state`, naming the file and the key, on a missing or unparsable frontmatter, a wrong value or an unknown key. `plugins/bdk/tests/run-templates.test.ts` puts every frontmatter template of the verifier agent, the verify and gate skills and `docs/bdk/concepts/run-state.md` through `bdk run status`.

Option 2 keeps a Markdown line as the contract and has no schema to grow with (`closed`, `parent` stay free text). Option 3 splits the decision from its report, so the two can drift; the verifier would need a command that writes, which `agents/verifier.md` forbids, plus one more permissioned call each pass; and `.claude/rules/bdk-cli.md` asks a new command for a problem an eval showed.

### Consequences

- Good: a reworded skill fails a unit test or stops the run with a named file, instead of a silent stage change; `status.ts` holds no regex over prose.
- Good: the gate fields every skill reads (`report`, `scope_log`, `parent`) are named keys, not lines matched by eye.
- Bad: two report conventions coexist. Reports only skills read (`execute/conform-NN.md`, `e2e/verdict.md`, the `Status:` line of author reports) keep their first decision line; moving them is worthwhile only when a CLI reads them.
- Bad: run directories written before this change stop `bdk run status` until their gate and report files are rewritten.
