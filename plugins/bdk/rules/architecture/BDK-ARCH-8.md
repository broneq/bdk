---
kind: house
paths:
  - "**"
stages:
  - design
  - plan
  - execute
  - review
measured:
  report: plugins/bdk/evals/RULES.md
  bullet: BDK-ARCH-8.2026-12
  class: corrects the model
---

**Where knowledge goes.** Knowledge about the code has four homes, written in the change that creates it: a cross-cutting invariant goes into a rule (`.claude/rules/` or the rule pack); a decision that is hard to reverse, surprising without context and the result of a real trade-off, or an exception the code cannot make clear, into an ADR; a domain term into the glossary; a module, its responsibility and the modules it uses into the module map of the C4 architecture doc. A change that adds a module, a domain term or such a decision updates its home in the same pull request. Nowhere else: no design notes, module READMEs or comments that explain the code.
