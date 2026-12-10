---
status: accepted
date: 2026-12-08
decision-makers: broneq
governs:
  - plugins/bdk/skills/design/**
  - plugins/bdk/skills/design-architecture/**
  - plugins/bdk/agents/designer.md
enforced-by: none
measured-by:
  - plugins/bdk/evals/design-architecture-grill-frontier
  - plugins/bdk/evals/design-architecture-grill-fourth-frontier
  - plugins/bdk/evals/design-architecture-grill-resume
  - plugins/bdk/evals/design-architecture-page-on-request
  - plugins/bdk/evals/design-architecture-page-resume
---

# ADR-0033: Design asks by grilling: frontiers in the conversation, Lavish on request

> **Amended by [ADR-0040](0040-one-intake-two-entry-points.md).** When the acceptance criteria are missing or vague, they are the root of the decision tree: the first frontier grills them.

## Context and Problem Statement

When the user is at the session, `/bdk:design` asks the user about the decisions the proposal and the code leave open. Until now the designer sorted its decisions into settled and open and showed only the open ones, all at once in the first round, on a Lavish form, for at most three rounds. Three things went wrong in use:

- **Assumptions never reached the user.** A decision the designer settled from the code, a convention or a rule was "settled" and never asked, so a wrong reading of the code went unseen until review.
- **Questions came before their prerequisites.** Round 1 held every open decision, also the ones whose options depend on another open answer ("which flag names the delimiter" next to "is there a delimiter option at all"), so the user answered questions that later did not apply.
- **No room to argue.** A form of radio buttons and a note invites picking, not discussing; the three-round cap took the recommended answer for whatever was still open.

The maintainer designs this way by hand: a grilling session in the conversation, round by round, until nothing is left silently assumed (Matt Pocock's `grilling` skill). How should the design stage ask?

## Decision Drivers

- **Correctness** (problem 2 of v3): what the designer assumes is checked by the user before it becomes a key decision.
- **One question at the right time:** a question is asked only when its answer can no longer be changed by another open one.
- **The designer stays a subagent** (ADR-0023): it keeps the code it read across questions, and the main thread stays small.
- **Resumable from files** (ADR-0029): a design broken off between questions continues without asking again.
- **Configurability** (problem 4 of v3) without a new key: `policy.questions` already says whether the stage may ask.

## Considered Options

1. **Grilling in the conversation:** the designer maps the decisions as a tree and asks its frontier, round after round, as text the main thread shows; Lavish only on request.
2. **Grilling on Lavish pages:** the same frontier, one page per frontier.
3. **`AskUserQuestion` for each frontier.**
4. **Keep the Lavish form** of open decisions, three rounds at most.
5. **The main thread grills**, and the designer only writes the design.
6. **Depend on Matt Pocock's skills** (`mattpocock-skills` plugin) in place of BDK's own text.

## Decision Outcome

**Chosen option: 1.**

- **Grilling replaces the default way the design asks** under `policy.questions: stop`. `decide-and-record` and the unattended path stay as they are; no settings key is added.
- **The frontier.** The designer maps every decision as a tree, each with the decisions it depends on, and asks only the frontier: every decision whose prerequisites are answered. Each question is numbered across the whole design, carries its recommended answer and is worded so "yes" accepts it. There is no limit on the number of frontiers: the design is drafted when the frontier is empty.
- **Assumptions on the frontier.** A decision the designer settled from the code, a convention, an ADR or a rule goes to the frontier for confirmation with its source (`file:line` or rule id). Terms that conflict with the glossary or are fuzzy, and invented edge cases that force a boundary between concepts, become questions too (as Matt Pocock's `domain-modeling`); a settled term is still only a bullet of `### Living documentation`, written by the plan after the gate (ADR-0028).
- **Text over `AskUserQuestion`.** The designer ends its turn with the frontier as text under the line `Grilling: frontier <n> of <change>`. The main thread of `/bdk:design`, or of `/bdk:design-architecture` typed by a user, shows it as it is and sends the user's reply back with `SendMessage`. Facts stay the designer's job, never the user's.
- **Lavish on request only.** When the user asks for a page, the designer writes the current frontier as the question page of `design-architecture` says, and every later frontier of that design while the user does not ask for the conversation again. The intent page of the design gate is unchanged.
- **Run state `design/grilling.md`.** The designer appends each frontier when it asks it and each answer (in the user's words, accepted or not) when it comes. A resumed design never asks an answered question again; the gate names it and `verify-design` fails a design that contradicts an answer.
- **Own adaptation, no dependency.** The grilling rules are BDK's own text (`design-architecture/references/grilling.md`) adapted from Matt Pocock's `grilling` and `domain-modeling` skills (MIT), with attribution, as `glossary/references/glossary-format.md` is.

Option 2 keeps the form that leaves no room to argue, and a page per frontier costs a browser round trip for a one-question frontier. Option 3 caps a call at four questions with short labels: an assumption with its source and its trade-off does not fit, and a free answer becomes "Other". Option 4 keeps the three problems above. Option 5 loads the code the designer read into the main thread, or makes the main thread ask about code it never read (ADR-0023). Option 6 fails on four counts: a dependency on another marketplace is blocked by default (`allowCrossMarketplaceDependenciesOn`); that repository has no `<name>--v<version>` tags to pin; its `domain-modeling` writes the glossary at once, against the design gate; and it would install 27 skills for two.

`propose` keeps its scope questions and the light-design question, the light design (ADR-0032) is unchanged, and `debug`, `triage` and the other skills that ask through Lavish or `AskUserQuestion` are unchanged: they are revisited after the user has used grilling.

### Consequences

- Good: every assumption the design rests on is seen by the user with its source before the gate.
- Good: no question is asked whose options another open answer could still change.
- Good: the conversation is the record the user argues in; `design/grilling.md` makes it resumable and checkable.
- Bad: more turns for the user than one form: a design with a deep tree takes several frontiers.
- Bad: the main thread must show the frontier as it is and not paraphrase it; that rests on the skill text and the eval cases, not on a check that runs on every PR.
- Bad: a session that cannot get a reply (an unattended run under `policy.questions: stop`) ends its turn on the frontier, as it ended on the form before.
