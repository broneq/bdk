---
description: "verify-plan, typed without a share, checks every part and the whole plan in plan/verify-1/all.md: it reads the plan rules per part and fails part 01, which breaks the project's plan rule API-DOC-1, naming the rule and the part."
tags: [block]
max_turns: 60
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Bash]
---

The plan for the add-csv-export change is written. Check the whole plan against the code before we start implementing: /bdk:verify-plan add-csv-export
