---
description: "verify-plan, typed without a share, checks every part and the whole plan in plan/verify-1/all.md: it fails a plan that leaves a present scenario unmarked (Empty ledger) and marks a missing behaviour as present (Count flag), and names each under Must address (#382)."
tags: [block]
max_turns: 60
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Bash]
---

The plan for the count-entries change is written. Check the whole plan against the code before we start implementing: /bdk:verify-plan count-entries
