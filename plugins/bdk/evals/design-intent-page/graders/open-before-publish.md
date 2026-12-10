---
type: regex
target: trace
pattern: 'npx -y lavish-axi [^"\n]*intent\.html[\s\S]*?"command":"(?:[^"\\]|\\.)*\btracker sync\b(?:[^"\\]|\\.)*--publish[ =]design\b'
---

The intent page is opened before the design is published, and nothing waits for an approval.
