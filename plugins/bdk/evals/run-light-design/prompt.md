---
description: "/bdk:run #3 on a Change that leaves nothing open: propose chooses a light design (decide-and-record), design runs scenarios-draft only (no explorer, no design verifier), the plan is drafted and verified, and the run stops at the one manual gate after the plan, which asks to approve the scenarios and the plan together."
tags: [orchestrator]
max_turns: 120
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, SendMessage, ToolSearch, Write, Edit, Bash]
---

/bdk:run #3
