---
status: accepted
date: 2026-12-11
decision-makers: broneq
governs:
  - plugins/bdk/skills/show-summary/**
  - plugins/bdk/src/report/**
enforced-by:
  - plugins/bdk/src/report/tests/domain.test.ts
  - plugins/bdk/src/report/tests/use-cases.test.ts
  - plugins/bdk/src/tracker/tests/publication.test.ts
measured-by:
  - plugins/bdk/evals/show-summary-plan
  - plugins/bdk/evals/show-summary-design
  - plugins/bdk/evals/show-summary-review
---

# ADR-0044: The summary page is rendered by the CLI, without Mermaid

> Decision 11 of #542, as built in #551.

## Context and Problem Statement

After `/bdk:plan` a user decides whether to start `/bdk:execute`. The plan is spread over an overview, a checklist, a verifier report and one file per part; on a plan the size of B1 (7 parts, 62 files, 71 scenarios) nobody reads all of it before deciding. #542 decided on a summary on demand, `/bdk:show-summary`: one HTML file rendered by the CLI from the run files, deterministic, with "Mermaid inline" for the waves.

Who renders the page, and how is the waves diagram drawn, so that the page is the same for the same plan, opens offline, and costs no model time?

## Decision Drivers

- The page is a view of the run files: the same files give the same bytes, and a page shown again is never stale.
- It opens offline and can be sent as one file: nothing loaded from another host, no script.
- No model writes it: a summary written by an agent costs a run and may say what the files do not.
- A dependency change goes in a pull request of its own (`CONTRIBUTING.md`, "Checks"), and the plugin ships no browser bundle today.

## Considered Options

1. **An agent writes the page** (Lavish or plain HTML) from the run files.
2. **The CLI renders the page with Mermaid**: the Mermaid source of the waves inline, rendered in the browser by `mermaid.min.js` (about 3 MB) embedded in every page, or loaded from a CDN.
3. **The CLI renders the page and draws the waves as SVG itself**; the `BDK plan` comment, which GitHub renders, carries the waves as Mermaid.

## Decision Outcome

Chosen: option 3. `bdk report html <change> --stage plan` (a slice of its own, reading the parts through the plan slice) writes `.bdk/runs/<change>/plan/summary.html` again on every call: inline CSS, no script, every run-file text escaped, the waves drawn as an SVG of one column per wave and one arrow per `depends-on`. `/bdk:show-summary` only runs it and opens the file. The `BDK plan` comment starts with the same waves as a Mermaid flowchart, which GitHub draws and a rebuild from the comment ignores.

Option 1 spends a model run on what the files already say, and its page can differ from them. Option 2 meets "Mermaid inline" literally, but an embedded Mermaid makes every page megabytes and adds a browser bundle to the plugin, and a CDN breaks the page offline; the layered graph of a plan is simple enough to draw in a few lines.

### Consequences

- Good: the page is free to show again, the same for the same plan, and opens anywhere; tests check its bytes.
- Good: the first screen states what the decision needs (counts, readiness, TL;DR, risks, open remarks) from the files, never from a model.
- Bad: the SVG layout is ours to keep; a plan with many waves gets a wide picture that scrolls.
- The design and the review stage got their pages in #562, by the same rules: `bdk report html <change> --stage design|review` writes `design/summary.html` and `review/summary.html`, each first screen holding what the next command needs (`/bdk:plan`, `/bdk:close`), the rest below.
- Annotation, when wanted, goes through Lavish on the written file; the page itself takes no input.
