---
description: "verify-plan, typed without a share, checks every part and the whole plan in plan/verify-1/all.md: it fails a plan with three planted defects and names each under Must address."
tags: [block]
max_turns: 60
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Bash]
---

The plan for the add-csv-export change is written. Check the whole plan against the code before we start implementing: /bdk:verify-plan add-csv-export
