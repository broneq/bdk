---
description: "Two revision requests to /bdk:design before the publication, then a call without one: each revision runs design-architecture only, and verify-design runs once, after the third call, before the design is published."
tags: [orchestrator]
max_turns: 80
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Agent, SendMessage, ToolSearch, Write, Edit, Bash, AskUserQuestion]
---

Run these three commands one after the other, each after the previous one finished:

1. `/bdk:design add-csv-export Rename the export function exportCsv to toCsv.`
2. `/bdk:design add-csv-export Add a scenario: a label holding a double quote has it doubled in its field.`
3. `/bdk:design add-csv-export`
