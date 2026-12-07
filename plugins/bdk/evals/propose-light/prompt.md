---
description: "An intent that leaves nothing open (balance() counts an entry without an amount as 0): propose writes the proposal and, under decide-and-record, chooses a light design in design/light.md."
tags: [block]
max_turns: 30
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

balance() should count an entry without an amount as 0, so one entry missing its amount no longer turns the whole balance into NaN. Start a change for that.
