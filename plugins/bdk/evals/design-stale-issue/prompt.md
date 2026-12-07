---
description: "/bdk:design after issue.md was edited outside BDK, after a passing design report and an approved gate: bdk run status names both stale, so only the verifier runs again on the edit (no explorer, no designer first), writes verify-2.md with its input hash, and the automatic gate is written again against the passing report."
tags: [orchestrator]
max_turns: 60
allowed_tools: [Read, Glob, Grep, Skill, Agent, SendMessage, ToolSearch, Write, Edit, Bash, AskUserQuestion]
---

I edited the issue of add-csv-export in another tool. Continue the design of add-csv-export.
