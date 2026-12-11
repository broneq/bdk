# Tracker specs - the design and the plan live on the issue

A change starts from an issue in the project's tracker ([ADR-0028](../../adr/0028-product-drops-openspec-for-adrs-glossary-c4-and-tracker-specs.md)). BDK never rewrites the issue's body: it stays what its author wrote. The run works on its spec in `.bdk/runs/<id>/issue.md`, and the design and the plan stage each publish their result at their end as one comment on the issue, `BDK design` and `BDK plan`, edited in place on every later publication ([ADR-0041](../../adr/0041-design-and-plan-as-tracker-comments.md)); the close adds the result of the review as `BDK review`. With `tracker.publish: artifacts` the three are issue artifacts instead of comments ([ADR-0045](../../adr/0045-bdk-documents-as-issue-artifacts.md), [below](#issue-artifacts)). The run reads the issue once at its start and writes back only at stage boundaries: 3 to 5 API calls a run.

The tracker is the `tracker` setting: `tracker.kind`, `tracker.address` and `tracker.instructions` ([settings](../reference/settings.md#tracker)). BDK reaches GitHub itself, with `bdk tracker` over the user's `gh`; any other tracker the agent uses as `tracker.instructions` say, with the tools the project has (a tracker MCP server, a CLI).

## The spec

The spec is `issue.md`, never the issue's body on the tracker. It holds three sections, in this order, and a fourth for a Change that touches the UI. `/bdk:intake` writes the first ([ADR-0040](../../adr/0040-one-intake-two-entry-points.md)); the design stage adds the others and rewrites them while the design changes: `/bdk:design-ui` the `## User experience` between the proposal and the scenarios, when it runs, and `/bdk:design-architecture` the scenarios and the key decisions.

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
- **Key decisions**: one `### D<n>` per choice a reviewer must know, with its reason and the options that lost; a decision taken by policy, a scope change and a kept deviation each carry a line saying so. A decision that meets the ADR bar links its ADR instead of repeating it. The section ends with `### Living documentation`: each ADR the design wrote as `proposed`, each module-map change and each glossary term the change brings, or `None.`; publishing the design accepts those ADRs (`bdk adr accept`, with the issues that implement them), a dropped one is deleted (`bdk adr reject`), and the plan gives each map and glossary change to the part that makes it true.

Exploration notes stay in `.bdk/runs/<id>/`, never on the issue.

## The BDK comments

`bdk tracker sync --run <id> --publish design` publishes `issue.md` as the `BDK design` comment; `--publish plan` publishes `plan/overview.md`, `checklist.md` and the plan parts as the `BDK plan` comment, and the design with it when the design comment does not hold the current `issue.md` (a Change planned straight from its issue publishes its proposal that way); `--publish review`, which `/bdk:close` runs, publishes `review/result.md` as the `BDK review` comment, with the design. No run is rebuilt from the review, and it has no record. The first line of each is a hidden marker that finds it again:

```markdown
<!-- bdk:design scope_log=SL-2 -->
**BDK design**: the acceptance criteria, scenarios and key decisions BDK works from.
...

---

## Proposal
...
```

`````markdown
<!-- bdk:plan issue=3b18e512dba79e4c -->
**BDK plan**: the plan parts BDK builds, one file each.
...

<details><summary><code>plan/parts/01.md</code></summary>

````markdown
...
````

</details>
`````

- The design marker names the last scope-log entry the design holds; the plan marker the hash of the `issue.md` the plan was made from, so a newer design makes the plan stale.
- The plan comment starts with its waves as a Mermaid flowchart, one box per wave and an arrow per `depends-on`, which GitHub draws; a rebuild from the comment ignores it, since the parts hold the same facts.
- The plan holds one fenced block per file, each fence longer than any fence inside it, after a hidden marker line naming the file's path (left out of the example above). Only `plan/overview.md`, `checklist.md` and `plan/parts/NN.md` are allowed, the overview first.
- When a BDK comment exists, the next publication edits it, the oldest one when there are several; a comment is never posted twice. The command writes nothing when the comment already holds the text.
- Every publication writes its record, `design/published.md` or `plan/published.md` ([run state](./run-state.md)): the comment's URL, the scope-log entry and the input hashes. A current record is the stage's end in `bdk run status`; an edit of its input after the publication makes it stale, as for any record ([ADR-0031](../../adr/0031-stages-check-input-contracts-and-stale-by-input-hash.md)).
- A comment holds at most 65536 characters; a larger publication stops before any write (`env/comment-too-long`).

With another tracker, the agent publishes the design and the plan as `tracker.instructions` say and writes the records itself.

### Issue artifacts

GitHub can attach versioned documents to an issue, issue artifacts (a preview in 2026; `gh issue artifact`). With `tracker.publish: artifacts` ([settings](../reference/settings.md#tracker-publish)) the three BDK documents are artifacts named `BDK design`, `BDK plan` (of GitHub's type `plan`) and `BDK review`, with the same text as the comments, marker first. Nothing else BDK writes becomes an artifact: each one is an API call.

- An artifact holds more than 1 MB, so a plan too long for a comment publishes as one artifact.
- Each publication that changes the text adds a version of the artifact; GitHub keeps every version and shows who made each.
- BDK reads the artifacts through their list, one REST call that answers each with its current text, and never one artifact alone: that call answers every version too.
- GitHub has no conditional write for artifacts, so the check of an edit made on GitHub is the one of the comments: the artifact in `issue.json` against the one the list answers before the write.
- `bdk tracker fetch` rebuilds the run from the artifacts, or from the comments of a run that published there before the setting changed: an artifact wins over a comment.
- A repository without artifacts refuses the first write (`env/tracker-failed`); set `tracker.publish` back to `comments`. BDK never detects it on its own, since the list answers `[]` there too and a test write would cost a call on every run.

## The local copy

| File | Written by | What it holds |
|---|---|---|
| `.bdk/runs/<id>/issue.md` | intake, the design and `bdk tracker fetch`, which rebuilds it from the `BDK design` comment | the spec the run works from and edits in place |
| `.bdk/runs/<id>/plan/overview.md`, `checklist.md`, `plan/parts/NN.md` | the plan, and `bdk tracker fetch`, which rebuilds them from the `BDK plan` comment | the plan |
| `.bdk/runs/<id>/source/issue.md` | `bdk tracker fetch`, on the first fetch of the run only (its result names it under `source`, with `written: true` or `false`) | the issue word for word: title, URL, state, body and every comment but BDK's own, the reference the AC are checked against; a later fetch keeps it |
| `.bdk/runs/<id>/issue.json` | `bdk tracker` only | what GitHub held at the last read or write: reference, title, state, body, parent, sub-issues with their blockers, blockers, comments with their ids and, with `tracker.publish: artifacts`, the artifacts; the BDK comments and artifacts in it are the base a later publication is compared against |
| `.bdk/runs/<id>/replaced/<path>` | `bdk tracker fetch` | a run file the fetch replaced with the tracker's version, kept as it was |

**The tracker wins.** `bdk tracker fetch --run <id>`, which intake runs for every Change started from an issue, compares the BDK comments with the run files. Where a file is missing or differs, it writes the comment's text, keeps the old file under `replaced/` and writes the publication record, so a run deleted locally resumes after its last publication and any report judged against a replaced file turns stale. Its result says per comment `none`, `current`, `rebuilt` or `unreadable: <why>`. Without a `BDK design` comment, the fetch writes the issue's body to `issue.md` only when the run has none.

`bdk tracker sync` compares each BDK comment on GitHub with the one in `issue.json` before it writes. When someone edited it on GitHub since the run read it, it writes nothing and stops with `env/comment-changed`; the stage then fetches, which takes the tracker's version.

## Checking the spec

`issue.md` is a plain file: you, an editor or another tool (a grilling session, for one) can change it between two stages. Before the design stage starts a verifier, `bdk tracker check --run <id>` reads it without a model or a tracker call ([ADR-0031](../../adr/0031-stages-check-input-contracts-and-stale-by-input-hash.md)) and answers no (exit 1) for:

- **A broken format**: no `## Proposal`, a level-2 heading twice or out of order (`## Proposal`, `## User experience`, `## Acceptance scenarios`, `## Key decisions`), a bullet of `### Acceptance` without its `AC-<n>` id or an id twice, `## Acceptance scenarios` with no `###` scenario that does not say `None.` or `Split into sub-issues.`, a scenario named twice, one without a `WHEN` or a `THEN`, or with its `THEN` before its `WHEN`. The design fixes it before the paid check.
- **An AC changed outside BDK**: an `AC-<n>` whose text differs from the `BDK design` comment in `issue.json`, the design last published, with no scope-log entry `By: user` after the one that publication holds (`scope_log` of `design/published.md`). Only you change an AC, so the design stage asks you once whether to keep the edit or restore the published text, and records a kept edit as a scope-log entry `By: user`. When it cannot ask (`policy.questions: decide-and-record`, or no way to ask), it records the entry `By: needs-user` and stops, as for any AC question.

With another tracker there is no `issue.json`, and the check covers the format only.

## Calls a run makes

```mermaid
flowchart TB
  P["/bdk:intake"] -->|"fetch: 1 call"| L[("issue.md, plan,<br/>issue.json")]
  P -.->|"an intent: no call"| D
  L --> D["/bdk:design"]
  D -->|"an intent: create, 1 call;<br/>publish design: 1 read, 1 write"| G[("the issue")]
  D -.->|"split: 1 read, 2 writes"| G
  L --> PL["/bdk:plan"]
  PL -->|"publish plan: 1 read, 1 write"| G
  L --> C["/bdk:close"]
  C -->|"sync: 1 read, 1 write"| G
```

| Stage boundary | Command | GitHub calls |
|---|---|---|
| intake: the source issue and the BDK comments (none from an intent) | `bdk tracker fetch` | 1 |
| design, a Change from an intent: the new issue | `bdk tracker create` | 1 |
| design: the `BDK design` comment | `bdk tracker sync --publish design` | 2 (one read, one write) |
| design, a large change: the sub-issues | `bdk tracker split --file <file>` | 3 (one read, two writes) |
| plan (and `/bdk:debug`): the `BDK plan` comment, with the design when it changed | `bdk tracker sync --publish plan` | 2 |
| close: the review, the summary, the design when a fix changed it, and the state | `bdk tracker sync --publish review --comment-file <file> --state closed` | 2 |
| any step that decides on the state of other issues | `bdk tracker states --issue <ref> ...` | 1 for all of them |

Each write is one GraphQL mutation that batches its operations: the comments added or edited and the state together; every sub-issue together; every blocked-by relation together. The read before a write checks the BDK comments against the base and finds the parent's other sub-issues; nothing between two boundaries calls GitHub. Every command prints its count of calls (`calls` in `--json`).

With `tracker.publish: artifacts`, artifacts go over REST, which has no batch: the fetch adds one call (the list), and a publication is one call for the list plus one per document whose text changed, with no GraphQL call unless a comment or the state is written too. A plan publication with a changed design makes 3 calls instead of 2, an unchanged one 1; the close makes 4 (the GraphQL read and write, the list and the review).

## Sub-issues

A large change splits into sub-issues when its design is published ([ADR-0028](../../adr/0028-product-drops-openspec-for-adrs-glossary-c4-and-tracker-specs.md), "Large changes split into sub-issues"): the parent keeps the proposal, the design (its `BDK design` comment) and the ADRs; sub-issues serve only a split; each sub-issue holds its own scenarios and runs its own plan, execute and close, one pull request each ([ADR-0007](../../adr/0007-no-stacked-pull-requests.md)). The split file `bdk tracker split` reads:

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

The designer (`/bdk:design-architecture`) writes the split file as `.bdk/runs/<change>/design/split.json` when it proposes a split; when the design is published, `/bdk:design` runs the command and gives each sub-issue its own Change, the run directory `.bdk/runs/<change>-<key>/` with the sub-issue fetched. The designer marks each piece `none` (its design settles the piece) or `full` (the piece holds decisions of its own); you change either with a revision request (`/bdk:design <change> <request>`):

- A `none` sub-issue gets a `design/published.md` naming the parent (`parent: <change>`): its scenarios were published with the parent's design, so its stages start at the plan and read the parent's key decisions.
- A `full` sub-issue gets a `design/parent.md` naming the parent, and no record: it starts at design, as a module of a large refactor designed on its own. Its designer and verifier read the parent's key decisions as binding: the verifier fails a decision that contradicts one, and a departure from one is a scope change you approve. You start those Changes after the parent, in the order of their `blocked-by`; `bdk run status` counts the parent as done.

## Errors

| Code | When | What to do |
|---|---|---|
| `env/tracker-not-github` | `tracker.kind` is `jira` or `other` | do the step as `tracker.instructions` say |
| `env/no-repository` | no `tracker.address` and no GitHub `origin` remote | `bdk config set tracker.address <owner>/<repo>` |
| `env/tracker-failed` | `gh` or GitHub refused the call; the message is GitHub's | check `gh auth status` and the reference |
| `env/no-local-copy` | `sync` or `split` before `fetch` or `create` | fetch the issue first |
| `env/comment-changed` | a BDK comment changed on GitHub since the run read it | `bdk tracker fetch --run <id>`: the tracker's version wins |
| `env/comment-too-long` | a publication over 65536 characters | cut the plan, or split the change |
| `env/no-plan` | `--publish plan` without `checklist.md` or plan parts | run the plan first |
| `env/unpublishable` | a plan file the comment cannot hold (a path outside the allowed ones) | fix the file |
| `usage/invalid-split` | the split file breaks a rule above | fix the file |

Sources: `plugins/bdk/src/tracker/`, `plugins/bdk/src/shared/gh/`, `plugins/bdk/tests/tracker.test.ts`.
