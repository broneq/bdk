# Living documentation and the tracker

How to turn a project's files and its git remote into the `docs` and `tracker` keys. Each `docs` key names where an artifact lives; BDK creates a missing one there when a stage first needs it. Write a key only for a location the project already uses that differs from the default: a project that has none of them gets no `docs` key.

## ADRs

Look for a directory of numbered decision records (`0001-<title>.md`, `ADR-001-<title>.md`, `001-<title>.md`): `docs/adr/`, `docs/adrs/`, `docs/decisions/`, `doc/adr/`, `doc/decisions/`, `docs/architecture/decisions/`, `architecture/decisions/`, `adr/`, `decisions/`; an `.adr-dir` file (adr-tools) names it. A Glob of `**/[0-9][0-9][0-9]*-*.md` outside `node_modules/` finds one with another name. Several candidates: the one holding the most records; tell the user the others in the report.

- `docs.adr.dir`: the directory, relative to the project root, without a trailing `/`. Leave it out when it is `docs/adr`.
- `docs.adr.layout`: `flat` when the records sit directly in the directory; `modules` (the default, leave it out) when they sit in subdirectories, one per module, with the system-wide ones in `global/`. An empty or new directory keeps `modules`.
- `docs.adr.index`: the file that lists the records (`README.md`, `index.md`) when it is not `<dir>/README.md`; leave it out otherwise. `bdk adr index` regenerates it, so a hand-written index there is replaced: name it in the report.

## Architecture doc

The C4 architecture doc: `docs/architecture.md` (the default), `ARCHITECTURE.md`, `docs/ARCHITECTURE.md`, `doc/architecture.md`, `docs/architecture/README.md`. Write `docs.architecture` when the project has one at another path. A diagram-only file (a `.drawio`, a `.puml`, an image) is not it. BDK keeps the module map in it as a `yaml bdk-architecture` block and writes its diagrams with `bdk arch render`; setup adds neither to an existing doc.

## Glossary

The domain glossary: `GLOSSARY.md` (the default), `GLOSSARY-MAP.md` for several contexts, `docs/glossary.md`, `docs/GLOSSARY.md`, `CONTEXT.md` or `CONTEXT-MAP.md` (Matt Pocock's earlier names). Write `docs.glossary` when the project has one at another path; a `*-MAP.md` wins over a single glossary, since it lists the glossary of each context.

## Tracker

Run `git remote -v` on its own and read the `origin` fetch URL (the first remote when there is no `origin`):

- `github.com` (`https://github.com/<owner>/<repo>.git`, `git@github.com:<owner>/<repo>.git`, `ssh://git@github.com/<owner>/<repo>`): `kind: github`, `address: <owner>/<repo>`, without `.git`.
- Another host, or no remote: look for the tracker the project names: issue keys such as `LEDG-123` in `CONTRIBUTING.md`, `CLAUDE.md` or `.github/pull_request_template.md`, an `atlassian` or `jira` server in `.mcp.json`, a tracker URL in `README.md`. A Jira project gives `kind: jira` and the URL of its board or issue list as `address`; another tracker gives `kind: other`.

`jira` and `other` also need `instructions`: how an agent reads, creates and edits an issue, adds a comment, sets the status and creates sub-issues with blocked-by relations, with the tools this project has (the MCP server's tool names, a CLI). Write what the files say; what they do not settle is an open question for step 4: "Which issue tracker holds this project's work?", recommended first the one found, and "Describe how to use it" for the instructions. When you cannot ask and no GitHub remote was found, write no `tracker` key and say in the report that BDK needs one before a Change starts (`/bdk:plan #<n>` or `/bdk:design`): `bdk config set tracker.instructions ...`, then `tracker.address`, then `tracker.kind`.

Shape:

```yaml
docs:
  adr:
    dir: doc/decisions
    layout: flat
  glossary: docs/glossary.md
tracker:
  kind: github
  address: acme/ledger
```
