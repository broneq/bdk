---
status: accepted
date: 2026-12-11
decision-makers: broneq
governs:
  - plugins/bdk/src/tracker/**
  - plugins/bdk/skills/close/**
enforced-by:
  - plugins/bdk/tests/tracker.test.ts
---

# ADR-0045: The BDK documents can be GitHub issue artifacts, opted in by `tracker.publish`; the close publishes the review

> Amends [ADR-0041](0041-design-and-plan-as-tracker-comments.md): the design and the plan may live in issue artifacts instead of comments, and a third document, the review, is published at the close. #566.

## Context and Problem Statement

Since ADR-0041 the design and the plan of a Change are two comments on its issue. A comment was never built to hold a document, and BDK works around that:

- A hidden marker on the first line is the only way to find the comment again.
- A comment holds at most 65536 characters, so a large plan stops the stage (`env/comment-too-long`).
- The plan files are folded into `<details>` blocks with fences longer than any fence inside them.
- The comment's edit history is hard to read, and nobody sees which version a stage published.

The result of the review stage (`review/result.md`: rounds, findings, what was deferred) is not published at all, so the issue does not show what the review found.

GitHub now attaches versioned documents to an issue: issue artifacts (private preview, `gh issue artifact` since gh 2.103). A spike on #566 found:

- They are REST-only (`/repos/{o}/{r}/issues/{n}/artifacts`). The list answers every artifact with its current body in one call. A single read also answers the full body of every version, megabytes after a few edits.
- A body of 1.1 MB is accepted.
- Every PATCH adds a version.
- There is no conditional write: `If-Match` gets a 400.
- The list answers `[]` even in a repository without the preview (`cli/cli`). Only a write can tell whether the repository has artifacts.

Where should the BDK documents live on a GitHub issue, which documents go there, and how does BDK find out whether a repository has artifacts?

## Decision Drivers

- Keep tracker calls few per run: every artifact write is one REST call, and REST has no batch like the GraphQL mutation.
- The issue shows the documents a reader needs - the design, the plan and the review - and nothing else of the run.
- BDK works the same in any repository, with or without the preview.
- A run never loses its rebuild from the tracker (ADR-0041, "the tracker wins").

## Considered Options

1. **Artifacts as an opt-in setting, `tracker.publish: comments | artifacts`, default `comments`.** The artifacts hold only the design, the plan and the review. The close also publishes the review in comments mode.
2. **Detect artifacts on their own**: try an artifact write and fall back to a comment when GitHub refuses it.
3. **Artifacts for every run file a reader might want**: the summary page as an HTML artifact, links to the pull request and ADRs, the exploration notes.
4. **Keep comments only** until artifacts leave the preview.

## Decision Outcome

**Chosen option: 1.**

- **The setting.** `tracker.publish` is `comments` by default. A project in the preview sets `artifacts`.
- **Artifacts mode.** `bdk tracker sync` publishes `BDK design` and `BDK review` as `generic` artifacts and `BDK plan` as a `plan` artifact.
  - The text is the same as the comment's, marker first, so the formatting, the parsing and the rebuild stay one code path.
  - An artifact is edited in place, so every publication that changes it adds a version.
  - A repository without artifacts refuses the first write (`env/tracker-failed`), and the user sets `comments` again.
- **Reads and the edit check.** BDK reads artifacts only through the list, in one call. The check for an edit made on GitHub stays the one of the comments: the base in `issue.json` against what the list answers just before the write, since GitHub has no conditional write.
- **Fetch.** `bdk tracker fetch` reads the artifacts with one more call and rebuilds the run from an artifact before a comment. A run that published comments before the setting changed still resumes.
- **The review.** `--publish review`, which `/bdk:close` runs when `review/result.md` exists, publishes it as `BDK review` with the design, in either mode.
  - It has no publication record, and no run is rebuilt from it: the close is the last stage.
  - In comments mode it rides in the close's one mutation, at no extra call.
- **Calls.** In artifacts mode a publication costs the list plus one call per changed document, and the GraphQL read and write only when a comment or the state goes too:
  - a plan publication with a changed design: 3 calls instead of 2;
  - the close: 4 calls instead of 2;
  - a fetch: 2 calls instead of 1.

Option 2 costs a failed write on every publication in every repository without the preview, and in 2026 that is most of them. A refused write cannot be told apart from a rate limit or a permissions error without guessing at GitHub's messages. Option 3 turns each run into tens of REST writes, against the call budget this decision keeps; the summary page stays local (#562). Option 4 keeps the 65536-character limit and the unreadable history for the teams that already have artifacts.

### Consequences

- Good: no size limit for a plan in artifacts mode. Each publication is a version GitHub shows with its author. The review is on the issue.
- Good: the default changes nothing for a project that does not opt in, apart from the `BDK review` comment at the close.
- Bad: artifacts mode spends more calls than comments mode, up to 4 at the close.
- Bad: artifacts are a preview, so their API may change without notice. The REST paths and the answer shape live in `plugins/bdk/src/tracker/domain/artifact.ts` and the offline `gh` stand-in, which are the places to update.
- Neutral: the code `env/comment-changed` keeps its name for an artifact edited on GitHub. Its message names the carrier.
