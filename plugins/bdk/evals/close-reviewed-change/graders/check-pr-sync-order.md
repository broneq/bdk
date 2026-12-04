---
type: regex
target: trace
pattern: '"subagent_type"\s*:\s*"bdk:verifier"[\s\S]*?"command"\s*:\s*"[^"]*\bgh pr create\b[\s\S]*?"command"\s*:\s*"(?:[^"\\]|\\.)*\btracker sync\b(?:[^"\\]|\\.)*--state[ =]closed'
---

The verifier runs before `gh pr create`, and the pull request before `bdk tracker sync --state closed` (a `tool_order` grader on Bash cannot load under the free check's grants).
