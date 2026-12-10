---
description: "verify-plan, typed without a share, checks every part and the whole plan in plan/verify-1/all.md: it passes a sound plan: every scenario owned once, only existing code named, every dependency declared."
tags: [block]
max_turns: 60
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Bash]
---

The plan for the add-csv-export change is written. Check the whole plan against the code before we start implementing: /bdk:verify-plan add-csv-export
