---
kind: house
paths:
  - "**"
stages:
  - execute
  - review
measured:
  report: plugins/bdk/evals/RULES.md
  bullet: BDK-CQ-4.2026-12
  class: corrects the model
---

**Comments.** Write no new comment; say it in the code. A comment that narrates the steps of a function becomes functions named after the steps; one that explains a name becomes a better name; one that explains a branch on a kind or a type becomes a design pattern; one that explains a decision or a workaround the code cannot make clear becomes an ADR with a one-line pointer (`// ADR-0012`). Allowed: a tool directive with a short reason (`eslint-disable`, `@ts-expect-error`, a pragma), a doc comment of a public library API that generates its documentation, a licence header, a one-line pointer to an ADR. No commented-out code; delete it.
