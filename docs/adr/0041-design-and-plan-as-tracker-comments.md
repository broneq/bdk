---
status: accepted
date: 2026-12-10
decision-makers: broneq
governs:
  - plugins/bdk/src/tracker/**
  - plugins/bdk/src/run/**
  - plugins/bdk/skills/design/**
  - plugins/bdk/skills/plan/**
  - plugins/bdk/skills/debug/**
  - plugins/bdk/skills/intake/**
enforced-by:
  - plugins/bdk/tests/tracker.test.ts
  - plugins/bdk/src/run/tests/stale.test.ts
  - plugins/bdk/src/run/tests/domain.test.ts
---

# ADR-0041: Design and plan are published as tracker comments; the issue body is never rewritten

> Supersedes the part of [ADR-0028](0028-product-drops-openspec-for-adrs-glossary-c4-and-tracker-specs.md) "The spec of a change" that makes the issue body the spec, edited in place. Amends [ADR-0031](0031-stages-check-input-contracts-and-stale-by-input-hash.md) (the design gate becomes a publication record, and the tracker wins over the run files) and [ADR-0040](0040-one-intake-two-entry-points.md) (the publication, not a gate, creates the issue of an intent). Decisions 1 and 4 of #542.

## Context and Problem Statement

Since ADR-0028 the design stage rewrote the issue's body into the spec (`## Proposal`, `## User experience`, `## Acceptance scenarios`, `## Key decisions`) and synced it at the design gate, after asking the user to approve the design (`policy.gates.design`). The plan stayed local in `.bdk/runs/<id>/`. Three things went wrong:

- **The body is the user's.** It is what a person filed, and other people and tools read and edit it. A rewrite replaced their words with BDK's, and every later edit on either side became a conflict (`env/body-changed`, a merge by an agent).
- **The plan lived only on one disk.** A run deleted, or the work moved to another machine or agent, lost the plan and the record of what was approved.
- **The gate asked twice.** Since ADR-0036 the user starts every stage; the design gate asked for an approval that starting `/bdk:plan` gives anyway.

Where do the design and the plan of a Change live, and what replaces the gate?

## Decision Drivers

- The issue stays what its author wrote; BDK adds, never rewrites.
- The design and the plan survive the run directory, and anyone with access to the issue sees them.
- One source of truth when the run files and the tracker disagree.
- No question the user answers by starting the next stage.

## Considered Options

1. **Two comments, `BDK design` and `BDK plan`, edited in place; the stage publishes at its end; the tracker wins.**
2. **Keep the body as the spec** with the gate (ADR-0028).
3. **A new comment per publication**, the history in the thread.
4. **Files in the repository** (a design and plan per Change, committed).

## Decision Outcome

**Chosen option: 1.**

- **Two comments.** `bdk tracker sync --publish design` publishes `issue.md`, the Change's spec in the run, as one comment on the issue; `--publish plan` publishes `checklist.md` and the plan parts as a second, each file in a fence, and the design comment with it when it does not hold `issue.md` yet (a Change planned straight from its issue publishes its proposal that way). A marker on the first line (`<!-- bdk:design scope_log=SL-n -->`, `<!-- bdk:plan issue=<hash> -->`) finds each comment, so the next publication edits it in place and none is posted twice. BDK never writes the issue's body; a Change opened from an intent gets a new issue whose body is its intent and acceptance criteria.
- **Publication replaces the gate.** A stage that verified its result publishes it and ends with its report; starting the next stage is the user's approval, and `/bdk:design <change> <revision request>` changes a published design. `policy.gates.design`, the design gate and the fix gate of `/bdk:debug` go; `policy.gates.review` stays. The proposed ADRs are accepted and the sub-issues of a split created when the design is published (the open question of #547: sub-issues stay for splits only, and the parent's comment holds the whole design).
- **Publication records.** `bdk tracker sync` writes `design/published.md` and `plan/published.md` (the comment, the last scope-log entry, the input hash). They replace `design/gate.md` and `debug/gate.md` in `bdk run status`: a designed Change passes the design stage with a current `design/published.md`, the plan stage needs a current `plan/published.md`, and a current record stands for its stage without a verifier report. An edit after a publication makes the record stale, as any input (ADR-0031).
- **The tracker wins.** `bdk tracker fetch`, which intake runs for every Change started from an issue reference, rebuilds `issue.md`, `checklist.md` and the plan parts from the comments wherever the run files lack or differ from them, keeps every replaced file under `replaced/`, and writes the records: a run deleted locally resumes after its last publication, and reports judged against the replaced files turn stale. A plan published against an older design is recorded with that design's hash, so a newer design makes it stale. A publication over a comment edited on the tracker since the run read it stops (`env/comment-changed`) and the stage fetches instead. `bdk tracker check` compares the acceptance criteria with the last published design, no longer with the body.

Option 2 keeps the conflicts and the extra question. Option 3 buries the current design under its history and breaks "find it by its marker"; GitHub keeps the edit history of a comment anyway. Option 4 brings back the committed Change artefacts ADR-0028 removed, and needs a branch before the design.

### Consequences

- Good: the issue's body stays as filed; the design and plan are readable on the issue and survive the run directory.
- Good: one command less to answer per Change, and the design and plan reach the tracker at the end of their stage, not only after a gate.
- Bad: GitHub caps a comment at 65536 characters; a larger plan stops the publication (`env/comment-too-long`) and has to be cut or split.
- Bad: the query reads the last 100 comments of an issue; on a longer thread an older BDK comment is not found, and a new one is posted.
- Bad: an edit of a comment on the tracker replaces the run's version at the next fetch; the run's version is kept under `replaced/`, not merged.

## More Information

Built in #547, part of #542. The comment format and the commands are in [Concepts: tracker specs](../bdk/concepts/tracker-specs.md).
