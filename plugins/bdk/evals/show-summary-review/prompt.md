---
description: "show-summary, typed with a reviewed Change and the stage review, renders review/summary.html with bdk report html --stage review and reports in at most five lines that add-total is ready to close: one round without findings, E2E PASS."
tags: [block]
max_turns: 20
allowed_tools: [Read, Glob, Grep, Skill, Bash]
---

Is the total command ready to ship? Show me the review: /bdk:show-summary add-total review
