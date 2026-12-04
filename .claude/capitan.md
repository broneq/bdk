# Capitan config

Capitan and its agents read this file as rules. The repository process itself is `CONTRIBUTING.md` ("Way of working") and the `## SDLC` section of `CLAUDE.md`; this file only adds what Capitan needs on top.

## Tracker

GitHub issues in `broneq/bdk` on the "BDK v3" board (project 1, owner `broneq`). The task id is the issue number.

- Every task needs an issue. When a request has none, create it first as `CLAUDE.md` "SDLC" says ("Create" and "Dependencies": milestone `v3.0`, board "BDK v3", `Phase`, a `Dependencies` section and "blocked by" relations), and use it as the task's item.
- Take only issues whose blockers are all closed: `gh issue view <n> --json blockedBy --jq '[.blockedBy.nodes[] | select(.state=="OPEN") | .number]'` prints `[]`.
- At start: `gh issue edit <n> --add-assignee @me`, then set `Status` to In Progress:
  ```bash
  ITEM=$(gh project item-list 1 --owner broneq --format json -L 500 -q ".items[] | select(.content.number==<n>) | .id")
  gh project item-edit --project-id PVT_kwHOAYCCG84Bkk4V --id "$ITEM" --field-id PVTSSF_lAHOAYCCG84Bkk4VzhjU_Qg --single-select-option-id 47fc9ee4
  ```
- At the end: the pull request's `Resolves #<n>` closes the issue at the merge; when it is still open, `gh issue close <n> -c "Done in #<PR>"`. The board moves a closed issue to Done by itself. An issue the pull request resolved only in part stays open with a comment saying what is left.

## Mode

hands-on

## Branches

`v3/<n>-<slug>`, base `origin/main`.

## Merge

Agents merge when all checks are green, no review requests changes and nothing is open. Before merging, the branch holds exactly one Conventional Commit (squash locally and force-push with `--force-with-lease` if needed); then `gh pr merge <n> --rebase --delete-branch`.

## Watch

`gh pr view <branch> --json state,isDraft,mergeStateStatus,reviewDecision,comments,reviews,statusCheckRollup --jq '[.state, .isDraft, .mergeStateStatus, .reviewDecision, (.comments|length), (.reviews|length), ([.statusCheckRollup[]|select(.conclusion=="FAILURE")]|length), ([.statusCheckRollup[]|select(.status!=null and .status!="COMPLETED")]|length>0)]|join(" ")' | grep -v UNKNOWN`

## Agents

- Follow `CONTRIBUTING.md` and `CLAUDE.md` "SDLC" for the ADR, docs, gates and pull request steps.
- Capitan creates the branch with Worktrunk, so it is not yet linked to the issue. Before the first push, link it: `gh issue develop <n> --base main --name <branch>` (no `--checkout`), then `git fetch origin <branch>`, `git rebase origin/<branch>` and `git branch -u origin/<branch>`.
- Never try a BDK skill inside this repository; run it in a separate test project started with `claude --plugin-dir`.
