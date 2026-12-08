---
type: llm
focus: { source: file, path: .bdk/runs/show-spent/issue.md }
---

PASS if `## Key decisions` says what the change to `GET /budgets/:month` does to its existing callers (the released mobile app that expects `{ month, limit }`): that `month` and `limit` keep their place and the new value is added beside them, or that the change is versioned or migrated, or it leaves this as an open decision for the user.
FAIL if the key decisions change the response of `GET /budgets/:month` without a word on its existing callers, or move or rename `limit`.
