# Tracker specs - the spec of a change lives in its issue

The spec of a change is its issue in the project's tracker ([ADR-0028](../../adr/0028-product-drops-openspec-for-adrs-glossary-c4-and-tracker-specs.md), "The spec of a change"). The body always holds the current spec, edited in place; each gate adds a summary comment, the audit trail. A run reads the issue once at its start, works on a local copy in `.bdk/runs/<id>/`, and writes back only at stage boundaries: 3 to 5 API calls a run.

The tracker is the `tracker` setting: `tracker.kind`, `tracker.address` and `tracker.instructions` ([settings](../reference/settings.md#tracker)). BDK reaches GitHub itself, with `bdk tracker` over the user's `gh`; any other tracker the agent uses as `tracker.instructions` say, with the tools the project has (a tracker MCP server, a CLI).

## The issue body

Three sections, in this order, and a fourth for a Change that touches the UI. `/bdk:intake` writes the first ([ADR-0040](../../adr/0040-one-intake-two-entry-points.md)); the design stage adds the others and rewrites them while the design changes: `/bdk:design-ui` the `## User experience` between the proposal and the scenarios, when it runs, and `/bdk:design-architecture` the scenarios and the key decisions.

```markdown
## Proposal

Source: source/issue.md

### Intent

> Accountants want the ledger in a spreadsheet.

### Acceptance

- AC-1: Exporting entries of 5, -2 and a void 10 gives a header and two rows.
- AC-2: The balance of those entries is 3.

### Binding for the plan

#### Implementation notes

Reuse the entry list of `src/ledger.js`; do not read the file twice.

## Acceptance scenarios

### Export skips void entries
- WHEN the ledger holds entries of 5, -2 and a void 10
- AND the user exports it as CSV
- THEN the file holds a header row and two entry rows

## Key decisions

### D1: The separator is `;`
The users' spreadsheet locale reads it (ADR-0012); `,` lost because amounts use a decimal comma.

### Risks

- A description holding `;` breaks a row -> quote every text field.
```

- **Proposal**: a copy, not a rewrite. `Source: source/issue.md` names the issue as fetched (it stays in the run directory); `### Intent` quotes the issue's goal; `### Acceptance` holds each item of the issue's acceptance criteria section or checklist word for word as `AC-n`, with an id that never changes, or `None.`; `### Binding for the plan` holds the issue's implementation notes and inputs word for word, which the plan follows, or `None.`. An issue or intent with no acceptance criteria gets them in the design, grilled with the user; when the user drops one, the design adds `### Out of scope`. Only the user changes an AC: a changed one keeps its id, its old text struck and the new text naming the scope log entry that changed it (`(SL-1)`). The scope log itself, `scope-log.md`, stays in the run directory.
- **User experience** (only for a Change that touches the UI): one `### Flow: <name>` per changed flow, with what the user sees where it fails, one `### Screen: <name>` per screen with a line per state (loading, empty, error, success and any other) and its accessibility, the mockups it chose by their run file name (`design/ui/<file>.html`, which stays in the run directory), and `### Needs from the architecture`, the data and API needs the key decisions answer. Every state a screen can reach has a scenario.
- **Acceptance scenarios**: one `###` heading per scenario with `WHEN` / `THEN` lines (`AND` continues either); a plan part names a scenario by its heading (`Scenario: Export skips void entries`), and the acceptance tests are written from them, test-first. A change with no behaviour to test, such as a refactor, says `None.` under the heading, and `## Key decisions` ends with a `### Acceptance` section naming the decision that meets each AC.
- **Key decisions**: one `### D<n>` per choice a reviewer must know, with its reason and the options that lost; a decision taken by policy, a scope change and a kept deviation each carry a line saying so. A decision that meets the ADR bar links its ADR instead of repeating it. The section ends with `### Living documentation`: each ADR the design wrote as `proposed`, each module-map change and each glossary term the change brings, or `None.`; approving the design accepts those ADRs (`bdk adr accept`, with the issues that implement them), a rejected one is deleted (`bdk adr reject`), and the plan gives each map and glossary change to the part that makes it true.

Plan parts and exploration notes stay in `.bdk/runs/<id>/`, never in the issue.

## The local copy

| File | Written by | What it holds |
|---|---|---|
| `.bdk/runs/<id>/issue.md` | `bdk tracker fetch` and `bdk tracker create`; then the run, which edits it | the body: the spec the run works from and edits in place |
| `.bdk/runs/<id>/source/issue.md` | `bdk tracker fetch`, on the first fetch of the run only (its result names it under `source`, with `written: true` or `false`) | the issue word for word: title, URL, state, body and every comment, the reference the AC are checked against; a later fetch keeps it |
| `.bdk/runs/<id>/issue.json` | `bdk tracker` only | what GitHub held at the last read or write: reference, title, state, parent, sub-issues with their blockers, blockers, comments, and the body, the base a later write is compared against |
| `.bdk/runs/<id>/issue.remote.md` | `bdk tracker sync`, when the body changed on GitHub since the base | GitHub's body, for the run to merge its edits into |

`bdk tracker sync` replaces the issue's body only when `issue.md` differs from the base. When someone edited the issue on GitHub meanwhile, it writes nothing, puts GitHub's body into `issue.remote.md`, moves the base to it and stops with `env/body-changed`; after the run merges its edits into `issue.md`, the same command goes through. A body changed on GitHub that the run did not edit is taken into `issue.md` by the next sync.

With another tracker, the agent keeps the body in `issue.md` the same way and writes no `issue.json`.

## Checking the body

`issue.md` is a plain file: you, an editor or another tool (a grilling session, for one) can change it between two stages. Before the design stage starts a verifier, `bdk tracker check --run <id>` reads it without a model or a tracker call ([ADR-0031](../../adr/0031-stages-check-input-contracts-and-stale-by-input-hash.md)) and answers no (exit 1) for:

- **A broken format**: no `## Proposal`, a level-2 heading twice or out of order (`## Proposal`, `## User experience`, `## Acceptance scenarios`, `## Key decisions`), a bullet of `### Acceptance` without its `AC-<n>` id or an id twice, `## Acceptance scenarios` with no `###` scenario that does not say `None.` or `Split into sub-issues.`, a scenario named twice, one without a `WHEN` or a `THEN`, or with its `THEN` before its `WHEN`. The design fixes it before the paid check.
- **An AC changed outside BDK**: an `AC-<n>` whose text differs from the body of `issue.json`, the body last synced to the tracker, with no scope-log entry `By: user` after the one the last gate approved (`scope_log` of `design/gate.md`). Only you change an AC, so the design stage asks you once whether to keep the edit or restore the synced text, and records a kept edit as a scope-log entry `By: user`. When it cannot ask (`policy.questions: decide-and-record`, or no way to ask), it records the entry `By: needs-user` and stops, as for any AC question.

With another tracker there is no `issue.json`, and the check covers the format only.

## Calls a run makes

```mermaid
flowchart TB
  P["/bdk:intake"] -->|"fetch: 1 call"| L[("issue.md,<br/>issue.json")]
  P -.->|"an intent: no call"| D
  L --> D["design gate"]
  D -->|"an intent: create, 1 call;<br/>sync: 1 read, 1 write"| G[("the issue")]
  D -.->|"split: 1 read, 2 writes"| G
  L --> C["/bdk:close"]
  C -->|"sync: 1 read, 1 write"| G
```

| Stage boundary | Command | GitHub calls |
|---|---|---|
| intake: the source issue (none from an intent) | `bdk tracker fetch` | 1 |
| design gate, a Change from an intent: the new issue | `bdk tracker create` | 1 |
| design gate: the spec and the gate summary | `bdk tracker sync --comment-file <file>` | 2 (one read, one write) |
| design gate, a large change: the sub-issues | `bdk tracker split --file <file>` | 3 (one read, two writes) |
| close: the summary and the state | `bdk tracker sync --comment-file <file> --state closed` | 2 |
| any step that decides on the state of other issues | `bdk tracker states --issue <ref> ...` | 1 for all of them |

Each write is one GraphQL mutation that batches its operations: the body edit, the comment and the state together; every sub-issue together; every blocked-by relation together. The read before a write checks the body against the base and finds the parent's other sub-issues; nothing between two boundaries calls GitHub. Every command prints its count of calls (`calls` in `--json`).

## Sub-issues

A large change splits into sub-issues at the design gate ([ADR-0028](../../adr/0028-product-drops-openspec-for-adrs-glossary-c4-and-tracker-specs.md), "Large changes split into sub-issues"): the parent keeps the proposal, the design and the ADRs; each sub-issue holds its own scenarios and runs its own plan, execute and close, one pull request each ([ADR-0007](../../adr/0007-no-stacked-pull-requests.md)). The split file `bdk tracker split` reads:

```json
{
  "sub-issues": [
    { "key": "schema", "title": "Void entries in the ledger", "body-file": "schema.md", "design": "none" },
    {
      "key": "export",
      "title": "CSV export",
      "body-file": "export.md",
      "blocked-by": ["schema"],
      "design": "full"
    }
  ]
}
```

- `key` names the entry for `blocked-by`; `body` holds the body, or `body-file` names a file relative to the split file.
- `design` is `none` (the default) or `full` ([ADR-0038](../../adr/0038-design-or-straight-to-the-plan.md)): a `none` sub-issue is designed by the parent and gets its scenarios from it, a `full` one runs a design of its own. The command prints it per sub-issue (`design: full`) and refuses any other value.
- The command refuses a split with a repeated key or title, an unknown or self `blocked-by`, or a cycle, before any call.
- A sub-issue that already exists under the parent with the same title is not created again, and a relation GitHub holds is not added again: after a partial failure the same command creates only what is missing.

Closing a sub-issue with `bdk tracker sync --state closed` closes the parent in the same write when every other sub-issue is closed.

The designer (`/bdk:design-architecture`) writes the split file as `.bdk/runs/<change>/design/split.json` when it proposes a split; when you approve it at the gate, `/bdk:design` runs the command and gives each sub-issue its own Change, the run directory `.bdk/runs/<change>-<key>/` with the sub-issue fetched. The designer marks each piece `none` (its design settles the piece) or `full` (the piece holds decisions of its own), and you approve that with the split:

- A `none` sub-issue gets a `design/gate.md` naming the parent (`parent: <change>`): its scenarios were approved with the parent's design, so its stages start at the plan and read the parent's key decisions.
- A `full` sub-issue gets a `design/parent.md` naming the parent, and no gate: it starts at design, as a module of a large refactor designed on its own. Its designer and verifier read the parent's key decisions as binding: the verifier fails a decision that contradicts one, and a departure from one is a scope change you approve. You start those Changes after the parent, in the order of their `blocked-by`; `bdk run status` counts the parent as done.

## Errors

| Code | When | What to do |
|---|---|---|
| `env/tracker-not-github` | `tracker.kind` is `jira` or `other` | do the step as `tracker.instructions` say |
| `env/no-repository` | no `tracker.address` and no GitHub `origin` remote | `bdk config set tracker.address <owner>/<repo>` |
| `env/tracker-failed` | `gh` or GitHub refused the call; the message is GitHub's | check `gh auth status` and the reference |
| `env/no-local-copy` | `sync` or `split` before `fetch` or `create` | fetch the issue first |
| `env/body-changed` | the body changed on GitHub since the base | merge `issue.remote.md` into `issue.md`, sync again |
| `usage/invalid-split` | the split file breaks a rule above | fix the file |

Sources: `plugins/bdk/src/tracker/`, `plugins/bdk/src/shared/gh/`, `plugins/bdk/tests/tracker.test.ts`.
