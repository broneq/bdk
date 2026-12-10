---
status: accepted
date: 2026-12-04
decision-makers: broneq
enforced-by: none
---

# ADR-0028: The product drops OpenSpec - living documentation is ADRs, a glossary and C4, the spec of a change lives in the issue tracker

> **Partly superseded by [ADR-0041](0041-design-and-plan-as-tracker-comments.md).** The issue body is no longer the spec and is never rewritten: the design and the plan are published as two comments, `BDK design` and `BDK plan`, edited in place, and the design gate is gone. Read "the body" and "the design gate" in "The spec of a change" below in these terms.
>
> **Amended by [ADR-0040](0040-one-intake-two-entry-points.md).** `/bdk:propose` is gone: intake copies an issue's acceptance criteria verbatim into the local `## Proposal`, and the issue of an intent is created by the design gate after the user approved its criteria. Read `/bdk:propose` below in these terms.

## Context and Problem Statement

[ADR-0003](0003-v3-architecture-skills-first.md) (D2-2) made OpenSpec with a BDK schema the living documentation of a BDK project: every piece of work is an OpenSpec Change (proposal, spec deltas, design, plan parts), and `openspec archive` merges the spec deltas into `openspec/specs/`, the description of what the product does today. [ADR-0005](0005-repository-process-without-openspec.md) removed OpenSpec from this repository's own process and left the product on it. The reasons ADR-0005 gives apply to every project BDK is installed in:

- **The living specs cannot be trusted.** `openspec archive` merges deltas by requirement name and can drop scenarios ([Fission-AI/OpenSpec#2033](https://github.com/Fission-AI/OpenSpec/issues/2033)). Beyond that defect, a per-capability requirement list maintained by agents ends up wrong and incomplete: nothing fails when it drifts from the code.
- **The dependency costs more than it gives.** Project schemas are experimental, so OpenSpec is pinned exactly (1.13.2); `openspec` hung in eval runs (#341, #300); a delta the archive refuses failed close (#373, #374). What BDK takes from OpenSpec is a directory skeleton, a format check and the unreliable merge.
- **Committed Change artifacts clutter the repository.** Proposals, deltas and designs of finished work stay in the tree and in the agent's context, next to the decisions that are still in force.

`bdk` has no release yet (#213), so no user project holds OpenSpec Changes to migrate. What does a BDK project keep as its living documentation, and where does the spec of a change live?

## Decision Drivers

- Living documentation that stays correct because something checks it, not because an agent is asked to update it (the objection to D2-1 in ADR-0003).
- Speed: an agent reads only the documentation that bears on its task.
- Correctness: every run still works from acceptance scenarios, a design and plan parts.
- An audit trail of what was decided and built, outside the agent's working context.
- Configurability: BDK joins projects that already keep their ADRs, architecture docs and issues somewhere.

## Considered Options

1. **Keep OpenSpec with the BDK schema** (ADR-0003, D2-2).
2. **Keep OpenSpec without `openspec archive`:** Changes for the run, no living specs.
3. **Own Change format with a BDK merge** (ADR-0003, D2-3).
4. **No OpenSpec:** living documentation is ADRs, a glossary and C4 architecture docs; the spec of a change lives in the issue tracker; the durable truth about behaviour is the acceptance tests.

## Decision Outcome

**Chosen option: 4.** OpenSpec leaves the product: the `bdk` schema, `bdk openspec install`, every `openspec` call in the skills and the pinned dependency go. Living specs do not come back in another form: what the product does is told by its acceptance tests, written test-first from the scenarios; why it does it that way is told by the ADRs.

### Living documentation

- **ADRs.** Recorded only when a decision is hard to reverse, surprising without context and the result of a real trade-off; the body follows Matt Pocock's minimal template (1-3 sentences, optional sections). Frontmatter:
  - `status`: `proposed`, `accepted`, `partially-implemented`, `implemented`, `superseded` or `deprecated`;
  - `date`;
  - `supersedes` / `superseded_by`, always reciprocal; a superseded ADR stays in the tree with its status;
  - `governs` (optional): path globs the decision binds; without it the decision binds the whole system;
  - `issues`: the tracker issues that implement the decision;
  - `implemented-by`: the pull requests that implemented it, a list, because a large decision lands in several.

  The design stage writes new ADRs as `proposed`; accepting the design at the design gate makes them `accepted` and a rejected one is deleted. Each `/bdk:close` adds its pull request to `implemented-by`, and `bdk adr` derives the status from the state of `issues`: none closed `accepted`, some `partially-implemented`, all `implemented`. An agent never sets these statuses by hand.
- **ADR layout and index.** System-wide decisions live in `docs/adr/global/`, decisions of one module in `docs/adr/<module>/` with `<module>` from the C4 module map; numbering is global. One index (`docs/adr/README.md`: ID, title, status, date, module, governs) is generated by `bdk adr index` from the frontmatter and never edited by hand. An agent reads the index first and opens only the ADRs that bind the paths of its task. `bdk check` fails on a stale index, a non-reciprocal supersession, a module directory missing from the module map, and an `implemented-by` that contradicts the status.
- **Glossary.** Matt Pocock's model: `GLOSSARY.md` for one context, `GLOSSARY-MAP.md` with a glossary per context for several; domain terms only, with the words to avoid; created lazily; an agent calls out a term used against the glossary.
- **C4 architecture docs.** Level 1 (context) and level 2 (containers) in full; level 3 only as a module map: each module with its responsibility, its path and the modules it talks to, nothing inside a module. The module map is machine-readable, and the Mermaid diagrams are generated from it with `layout: elk`. `bdk arch check` (language-agnostic) checks that every module path exists, every source directory belongs to a module and the diagrams match the map; whether the real imports keep to the allowed dependencies is checked by the stack's own tool (dependency-cruiser, import-linter, ArchUnit) run through `bdk check` ([ADR-0011](0011-checks-only-through-bdk-check.md)) when the stack has one.
- **Upkeep.** Every stage reads the three on demand. The design stage proposes their changes and the user accepts them at the design gate. `/bdk:close` checks that the diff did not leave them behind (a new module, a new term, a new decision) and reports a finding when it did.
- **Where knowledge goes.** Only four places: the rule pack and `.claude/rules/` for cross-cutting invariants, ADRs for decisions and for exceptions code cannot make clear, the glossary for terms, C4 for modules and boundaries. A comment in code is not one of them: a new comment is a finding whose fix is a split, a better name, a design pattern or, at the implementer's choice, an ADR. The exceptions are tool directives with a short reason, doc comments of a public library API that generate its documentation, licence headers and a one-line pointer to an ADR (`// ADR-0012`). An internal block skill run in the review round checks this: the CLI picks the comment lines out of the diff, the model judges them.

### The spec of a change

- **The issue is the spec.** `/bdk:propose` creates the issue with the proposal in its body; the design stage adds the acceptance scenarios (WHEN / THEN) and the key decisions to the same body, edited in place so it always holds the current spec; each gate adds a summary comment, the audit trail. Plan parts and exploration notes stay local in `.bdk/runs/<id>/`, outside git; a run fetches the issue once at its start and works on the local copy, which `/bdk:spec-conformance` checks against.
- **Few tracker calls.** BDK writes to the tracker only at stage boundaries (issue created after propose; one body edit and one comment at the design gate; one comment and the status at close), 3-5 API calls a run.
- **Large changes split into sub-issues.** The design stage proposes a split at the design gate and the user decides. The parent holds the proposal, the design and the ADRs, with one design gate for all; each sub-issue holds its own scenarios and runs its own plan, execute and close, one pull request each, landing one after another ([ADR-0007](0007-no-stacked-pull-requests.md)) with "blocked by" relations between them. Closing the last sub-issue closes the parent.
- **Any tracker, described by configuration.** The project's settings name the tracker (GitHub, Jira or another) and say how to read and write issues and sub-issues; the agent uses the tools the project has (`gh`, a tracker MCP server). GitHub is the first tracker supported and covered by evals. A tracker is required; a local mode without one is not in v3.0.

### Configuration

`.bdk/settings.json` ([ADR-0008](0008-configuration-layers-required.md)) says where each artifact lives, because a project BDK joins may keep them elsewhere: `docs.adr.dir` (default `docs/adr`, with system-wide ADRs in `global/`), `docs.adr.index` (default `docs/adr/README.md`), `docs.adr.layout` (`modules` by default, `flat` for a project with one ADR directory), `docs.architecture` (default `docs/architecture.md`), `docs.glossary` (default `GLOSSARY.md`) and `tracker`. `/bdk:setup` detects the locations a project already uses and writes them there; skills and the CLI take these paths from the settings only.

### Consequences

- ✅ No experimental dependency, exact pin or `openspec` process in a run; one install step fewer.
- ✅ Every piece of living documentation is either generated or checked by a deterministic command, so drift fails a check instead of going unseen.
- ✅ An agent reads the ADR index and the ADRs for its paths instead of the whole spec tree.
- ✅ The repository holds decisions in force, not the proposals and designs of finished work; their history stays in the tracker.
- ❌ No per-capability list of requirements: a reader finds the behaviour in the acceptance tests, the scenarios of closed issues in the tracker.
- ❌ BDK needs a tracker and writes to it; a project without one cannot run BDK in v3.0.
- ❌ Most skills, their evals and the Concepts pages change, and `bdk` gains `adr`, `arch` and tracker-aware commands to build and test.
- 🟡 A run depends on the tracker at its start and at its gates only; between them it works offline on its local copy.

### Implementation Requirements

The implementation is split into sub-issues of #459, each with its own pull request.

## Pros and Cons of the Options

### 1 - OpenSpec with the BDK schema

- ✅ Already built; Change artifacts match the stages.
- ❌ Living specs that lose scenarios and drift unseen; an experimental, exactly pinned dependency that hung in evals.

### 2 - OpenSpec without the archive

- ✅ Removes the unreliable merge.
- ❌ Keeps the dependency for a directory skeleton and a format check the CLI can do; leaves no living documentation at all.

### 3 - Own Change format with a BDK merge

- ✅ Full control over the format and the merge.
- ❌ Rebuilds the living specs that cannot be kept correct, plus a parser, a validator and a merge to maintain, as in draft 1.

### 4 - ADRs, glossary, C4 and tracker specs

- ✅ Each artifact is small, has one owner stage and a deterministic check; the spec of a change lives where its history and audit already are.
- ❌ Requires a tracker; the behaviour of the product is documented only by its tests.

## More Information

- Decided in a grilling session with the maintainer: #458.
- Sources of the model: Matt Pocock's `domain-modeling` skill (ADR bar and template, glossary format); the `signal-workflow` plugin (ADR statuses and supersession in frontmatter, a derived ADR index, `governs`-style path selection, the per-module ADR layout).
- This ADR replaces the living-documentation part (D2) of [ADR-0003](0003-v3-architecture-skills-first.md) and the sentence of [ADR-0005](0005-repository-process-without-openspec.md) that kept the product on OpenSpec. This repository's own process stays as ADR-0005 decided.
- It also amends the ADRs that named OpenSpec artifacts as current, each with a note under its title (#486): [ADR-0005](0005-repository-process-without-openspec.md), [ADR-0013](0013-review-fixes-as-fix-parts.md), [ADR-0015](0015-spec-conformance-every-round-and-at-close.md), [ADR-0016](0016-bug-fix-is-a-reproduced-one-part-change.md), [ADR-0020](0020-e2e-drives-proposal-user-processes.md) and [ADR-0021](0021-part-edits-only-its-files-contract-defect-stops.md).
