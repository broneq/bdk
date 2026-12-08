---
status: accepted
date: 2026-12-08
decision-makers: broneq
governs:
  - plugins/bdk/skills/design/**
  - plugins/bdk/skills/design-ui/**
  - plugins/bdk/skills/explore-ui/**
  - plugins/bdk/skills/design-architecture/**
  - plugins/bdk/agents/ui-designer.md
enforced-by:
  - plugins/bdk/src/tracker/tests/body.test.ts
  - plugins/bdk/src/config/tests/models.test.ts
measured-by:
  - plugins/bdk/evals/design-ui-web
  - plugins/bdk/evals/design-ui-asks-first
  - plugins/bdk/evals/design-ui-cli-skipped
---

# ADR-0034: Design the user experience before the architecture, in the same stage

## Context and Problem Statement

The design stage had no UX dimension beyond "what the user sees on failure": the designer weighed where the logic lives, data shapes and interfaces, and a screen's loading, empty and error states, its layout and its accessibility were left to the implementer, who found them in review or never. A Change that touches the UI needs those decided with the user, and from the screens as they are. Where in the design stage does that happen, and on which agent?

## Decision Drivers

- What the user sees is the reason for the Change; the architecture serves it, not the other way round.
- The user should never answer two sets of questions whose answers depend on each other.
- A Change without a UI pays nothing for it.
- One stage, one gate, one verifier: a second stage adds a gate and a resume path for little gain.

## Considered Options

1. **A UI block before the architecture block, in `/bdk:design`, on its own agent** (`design-ui` on `bdk:ui-designer`, then `design-architecture` on `bdk:designer`), triggered by the code map or a setting.
2. **The UI block and the architecture block in parallel**, both after the map.
3. **The designer covers the UI too**, one block with a longer checklist.
4. **A stage of its own** before `/bdk:design`, with its own gate.

## Decision Outcome

**Chosen option: 1.** `/bdk:design` runs explore (with a UI explorer `explore-ui` when the Change may touch the UI), then `design-ui` when the UI map exists, then `design-architecture` (the former `design-draft`), then `verify-design` and the one gate. The UI rounds of questions end before the first architecture round, and data or API needs the UI designer finds are handed to the architecture designer, never decided. `policy.design.ux: auto | on | off` (`auto` when absent) forces the UX design on or off; under `auto` the UI explorer starts beside the others with a `browser` item of `tools.e2e`, or alone after the code map marks a UI surface (`ui: yes`). The section `## User experience` sits between `## Proposal` and `## Acceptance scenarios`, and `bdk tracker check` holds that order. Mockups are self-contained HTML run files, `design/ui/*.html`.

- Option 2 is faster, but a UI choice that needs data the architecture does not provide (or the reverse) surfaces only in the verifier, a dearer loop, and the user gets two pages of questions at once whose answers depend on each other.
- Option 3 keeps one agent, but one context then holds frontend and accessibility guidance next to architecture and the non-functional needs, and the UX questions mix into the architecture frontiers.
- Option 4 adds a gate and a resume path per Change for a decision the existing gate approves as well.

### Consequences

- Good: screens, states and their scenarios are settled with the user before the plan; a CLI-only Change runs no UI block and is asked no UI question.
- Good: one more `models` role, `models.ui-designer`, so a team picks its model.
- Bad: a UI Change pays one more opus agent and one more round of questions before the architecture.
- Bad: the eval sandbox cannot bind a local port, so the evals check only the code-reading path of the UI explorer; looking at the running page is checked by hand.
- The rename `design-draft` -> `design-architecture` removes `/bdk:design-draft`.
