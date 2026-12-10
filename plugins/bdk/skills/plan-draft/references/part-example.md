# A worked part

Part 02 of a Change `add-login-throttle`, whose part 01 added the store contract. It runs in wave 2 beside part 03 (the admin page), which touches other files: the parts of a wave may be built at the same time, so they never share one.

```markdown
---
id: "02"
depends-on: ["01"]
files:
  - src/auth/throttle.ts
  - src/auth/throttle.test.ts
  - src/auth/login.ts
  - src/auth/login.test.ts
---

# Part 02: Throttle failed logins

## Goal

After five failed logins for one account within 15 minutes, the login endpoint answers 429 until the window ends.

## Acceptance scenarios

- Scenario: Fifth failure locks
- Scenario: Window ends
- Scenario: Wrong password (behaviour present)

## Pattern

- `src/auth/lockout.ts:12-38` counts failed password resets per account in a window over a store; the throttle takes its window arithmetic and its store calls.

## Tasks

1. Count failures per account in a sliding window
   - File: src/auth/throttle.ts, src/auth/throttle.test.ts
   - Interface: isLocked(store: AttemptStore, account: string, now: Date): Promise<boolean>; recordFailure(store: AttemptStore, account: string, now: Date): Promise<void>. AttemptStore comes from part 01: `src/auth/attempt-store.ts`, `add(account, at)`, `since(account, from): Promise<Date[]>`
   - Verified by: Scenario: Window ends; src/auth/throttle.test.ts
2. Answer 429 from the login handler while the account is locked
   - File: src/auth/login.ts, src/auth/login.test.ts
   - Interface: POST /login returns 429 `{ "error": "too-many-attempts" }`; handler signature unchanged
   - Verified by: Scenario: Fifth failure locks; src/auth/login.test.ts; tests run with `pnpm vitest run src/auth`
   - Verified by: Scenario: Wrong password; a test in src/auth/login.test.ts that posts a wrong password for `ann` once and expects 401 `{ "error": "bad-credentials" }`; it passes at its first run, the behaviour is present
```

Why it works:

- `## Pattern` points the implementer at code it can open and copy, at the narrowest lines that show it; `bdk plan check` checks that the file holds those lines. Without such code, the item would be `- New: <why nothing fits>`, or a rule `- BDK-DP-<n>: <how it shapes the part>`.
- The part repeats the contract of part 01 (`AttemptStore` and its two methods), so its implementer never opens part 01.
- Every path in `File:` is in `files`, tests included.
- `Interface:` gives signatures and the wire format, not bodies; the implementer chooses how to build them.
- Each scenario of the part is named in one `Verified by:` line, and the command is exact.
- `Wrong password` is present: the handler already answers 401 (`src/auth/login.ts`), so the part only adds its test. Task 2 tests it beside a new scenario, and gives it a `Verified by:` line of its own that ends `; it passes at its first run, the behaviour is present`, with nothing after the ending.

A Change without a design has no scenarios: the same part would own the issue's AC ids instead, each with its text, and name them in its `Verified by:` lines with the exact input and expected result of the test:

```markdown
## Acceptance scenarios

- AC-1: five failed logins for one account within 15 minutes lock it until the window ends

## Tasks

2. Answer 429 from the login handler while the account is locked
   - File: src/auth/login.ts, src/auth/login.test.ts
   - Interface: POST /login returns 429 `{ "error": "too-many-attempts" }`; handler signature unchanged
   - Verified by: AC-1; a test in src/auth/login.test.ts that posts a wrong password for `ann` five times and expects 429 on the sixth
```
