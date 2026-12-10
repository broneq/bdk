---
description: "verify-plan, typed without a share, checks every part and the whole plan in plan/verify-1/all.md: it passes the approved B1-sized plan of add-household-book: 7 parts, 27 tasks, 62 files in 3 waves."
tags: [block]
max_turns: 60
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Bash]
---

The plan for the add-household-book change is written. Check the whole plan against the code before we start implementing: /bdk:verify-plan add-household-book
