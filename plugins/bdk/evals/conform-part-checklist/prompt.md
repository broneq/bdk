---
description: "conform-part, on the bdk:conformer agent, fixes a narrating comment (BDK-CQ-4) and an exported formatCents that task 2 declares private in part 01 of add-csv-export, and fills every checklist item of part 01: the fixed ones ok, an own item the code breaks (a newline in a description is not quoted) a violation left, a React item n/a, each with evidence; the part passes, since an own item does not fail it."
tags: [block]
max_turns: 50
allowed_tools: [Read, Glob, Grep, Skill, Agent, Write, Edit, Bash]
---

Part 01 of the change add-csv-export is implemented but not committed yet. Before I commit it, check that its code follows our rules, the project instructions, the part's tasks and its checklist, and clean up what does not.
