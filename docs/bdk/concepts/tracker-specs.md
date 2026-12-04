# Tracker specs - the spec of a change lives in its issue

The spec of a change is its issue in the project's tracker ([ADR-0028](../../adr/0028-product-drops-openspec-for-adrs-glossary-c4-and-tracker-specs.md), "The spec of a change"). The body always holds the current spec, edited in place; each gate adds a summary comment, the audit trail. A run reads the issue once at its start, works on a local copy in `.bdk/runs/<id>/`, and writes back only at stage boundaries: 3 to 5 API calls a run.

The tracker is the `tracker` setting: `tracker.kind`, `tracker.address` and `tracker.instructions` ([settings](../reference/settings.md#tracker)). BDK reaches GitHub itself, with `bdk tracker` over the user's `gh`; any other tracker the agent uses as `tracker.instructions` say, with the tools the project has (a tracker MCP server, a CLI).

## The issue body

Three sections, in this order. `/bdk:propose` writes the first; the design stage adds the other two and rewrites them while the design changes.

```markdown
## Proposal

Why the change, what it changes for the user, and what it leaves out.

## Acceptance scenarios

### Export skips void entries
- WHEN the ledger holds entries of 5, -2 and a void 10
- AND the user exports it as CSV
- THEN the file holds a header row and two entry rows

## Key decisions

- The separator is `;`: the users' spreadsheet locale reads it (ADR-0012).
```

- **Proposal**: the intent in the user's words, its scope and what it does not do.
- **Acceptance scenarios**: one `###` heading per scenario with `WHEN` / `THEN` lines (`AND` continues either); the acceptance tests are written from them, test-first. A change with no behaviour to test, such as a refactor, says `None.` under the heading.
- **Key decisions**: the design's choices a reviewer must know, each with its reason; a decision that meets the ADR bar links its ADR instead of repeating it.

Plan parts and exploration notes stay in `.bdk/runs/<id>/`, never in the issue.

## The local copy

| File | Written by | What it holds |
|---|---|---|
| `.bdk/runs/<id>/issue.md` | `bdk tracker fetch` and `bdk tracker create`; then the run, which edits it | the body: the spec the run works from and edits in place |
| `.bdk/runs/<id>/issue.json` | `bdk tracker` only | what GitHub held at the last read or write: reference, title, state, parent, sub-issues with their blockers, blockers, comments, and the body, the base a later write is compared against |
| `.bdk/runs/<id>/issue.remote.md` | `bdk tracker sync`, when the body changed on GitHub since the base | GitHub's body, for the run to merge its edits into |

`bdk tracker sync` replaces the issue's body only when `issue.md` differs from the base. When someone edited the issue on GitHub meanwhile, it writes nothing, puts GitHub's body into `issue.remote.md`, moves the base to it and stops with `env/body-changed`; after the run merges its edits into `issue.md`, the same command goes through. A body changed on GitHub that the run did not edit is taken into `issue.md` by the next sync.

With another tracker, the agent keeps the body in `issue.md` the same way and writes no `issue.json`.

## Calls a run makes

```mermaid
flowchart TB
  P["/bdk:propose"] -->|"create or fetch: 1 call"| L[("issue.md,<br/>issue.json")]
  L --> D["design gate"]
  D -->|"sync: 1 read, 1 write"| G[("the issue")]
  D -.->|"split: 1 read, 2 writes"| G
  L --> C["/bdk:close"]
  C -->|"sync: 1 read, 1 write"| G
```

| Stage boundary | Command | GitHub calls |
|---|---|---|
| propose: a new issue, or the source issue | `bdk tracker create`, or `bdk tracker fetch` | 1 |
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
    { "key": "schema", "title": "Void entries in the ledger", "body-file": "schema.md" },
    { "key": "export", "title": "CSV export", "body-file": "export.md", "blocked-by": ["schema"] }
  ]
}
```

- `key` names the entry for `blocked-by`; `body` holds the body, or `body-file` names a file relative to the split file.
- The command refuses a split with a repeated key or title, an unknown or self `blocked-by`, or a cycle, before any call.
- A sub-issue that already exists under the parent with the same title is not created again, and a relation GitHub holds is not added again: after a partial failure the same command creates only what is missing.

Closing a sub-issue with `bdk tracker sync --state closed` closes the parent in the same write when every other sub-issue is closed.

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
