---
description: "/bdk:run --until design #2 on a project with automatic gates: the run proposes and designs the Change of issue 2, passes the automatic design gate, and stops there - run.json holds the stop point, no plan part is drafted, no planner starts, and the reply names /bdk:run as what continues it at the plan."
tags: [orchestrator]
max_turns: 120
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, SendMessage, ToolSearch, Write, Edit, Bash]
---

/bdk:run --until design #2
