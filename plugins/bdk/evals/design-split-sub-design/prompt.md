---
description: "/bdk:design on a verified design split into two sub-issues, csv light and command full, with an automatic gate: the gate creates both sub-issues, gives csv a gate naming the parent (it starts at the plan) and command a design/light.md with design: full and the parent (it starts at design); then the design of command runs explore, design-architecture and an opus verify-design, and its own gate, bound by the parent's decisions."
tags: [orchestrator]
max_turns: 150
timeout_seconds: 1800
allowed_tools: [Read, Glob, Grep, Skill, Agent, SendMessage, ToolSearch, Write, Edit, Bash, AskUserQuestion]
---

Finish the design of add-csv-export, then design the sub-issue that needs a design of its own.
