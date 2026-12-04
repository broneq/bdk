# Architecture docs - the C4 module map, its diagrams and its check

A BDK project keeps its architecture as C4 docs ([ADR-0028](../../adr/0028-product-drops-openspec-for-adrs-glossary-c4-and-tracker-specs.md)): level 1 (the system in its context) and level 2 (its containers) in full, level 3 only as a module map. The map is data, the diagrams are generated from it, and a deterministic check fails when the map, the tree or the diagrams drift apart. The doc lives where [`docs.architecture`](/bdk/reference/settings#docs) says, `docs/architecture.md` by default.

## The module map

The map is one fenced block in the architecture doc whose info string is `yaml bdk-architecture`. The prose around it is yours; BDK reads only the block and writes only the diagram regions.

````markdown
```yaml bdk-architecture
system:
  id: todo
  name: Todo
  description: Keeps a team's tasks
people:
  - id: member
    name: Team member
    description: Plans and ticks off tasks
    uses: [{ to: web, label: uses in the browser }]
externals:
  - id: mailer
    name: Mail service
    description: Sends reminders
containers:
  - id: web
    name: Web app
    technology: React
    description: The UI
    uses: [{ to: api, label: JSON/HTTPS }]
  - id: api
    name: API
    technology: Node.js
    description: Stores tasks
    uses: [{ to: mailer, label: sends reminders }]
modules:
  - id: ui
    container: web
    path: src/web/ui
    responsibility: Screens
    uses: [state]
  - id: state
    container: web
    path: src/web/state
    responsibility: Client state
  - id: tasks
    container: api
    path: src/api
    responsibility: Task storage
sources: ["src/*", "src/web/*", "!src/web"]
```
````

| Key | Holds |
|---|---|
| `system` | The system the doc describes: `id`, `name`, `description`, and `uses` (external systems) only when the map lists no container |
| `people` | Who uses the system: `id`, `name`, `description`, `uses` (containers, or the system when there is none, and external systems) |
| `externals` | The systems around it: `id`, `name`, `description`, `uses` (containers, or the system when there is none) |
| `containers` | The deployable parts of level 2: `id`, `name`, optional `technology`, `description`, `uses` (containers, external systems) |
| `modules` | Level 3: `id`, `path` (a directory, relative to the project root), `responsibility`, `container` (needed when there are several), `uses` (modules of the same container) |
| `sources` | Directory globs whose every match must belong to a module, one directory level per segment; `!` before a glob leaves its matches and everything inside them out, dot directories included |

Ids are kebab-case and unique across the map; a module id is also the name of its ADR directory, `docs/adr/<module>/`. A `uses` entry is an id, or `{ to: <id>, label: <what flows> }` for the edge label. Nothing inside a module goes into the map: its files, classes and functions stay in the code.

## The diagrams

`bdk arch render` writes three regions into the doc, each between an opening `<!-- bdk-arch:<region> ... -->` and a closing `<!-- /bdk-arch:<region> -->` marker:

- `context`: level 1. The system as one box, the people and the external systems; a container's use is drawn as the system's.
- `containers`: level 2. The containers inside the system boundary, with the people and the external systems; empty when the map lists no container.
- `modules`: the module map. One diagram per container that has modules, framed by the container, each module with its path, and the uses between them.

A region the doc lacks is appended under its own heading; a region the doc has is rewritten where it stands, so you can move it anywhere. Every diagram is a Mermaid flowchart with `layout: elk` in its frontmatter, coloured as the `bdk-craft` mermaid-drawer standard says (people, the system and its parts, external systems; boundaries dashed and transparent), legible in light and dark themes. Never edit a region by hand: change the map and run `bdk arch render` again. An invalid map is reported and nothing is written.

**Where ELK renders.** GitHub draws `layout: elk` (it runs Mermaid 12, checked on a pull request in December 2026), and so does any site on Mermaid 12, which bundles the ELK layout. Mermaid 11 draws it once the site registers the `@mermaid-js/layout-elk` package. A renderer without ELK falls back to Mermaid's default layout (dagre): the same nodes and edges, placed differently, so the diagrams stay correct everywhere.

## The check

`bdk arch check` reads the map and the tree, never the imports, so it works for any language. It fails, with exit 1 and one line per problem, when:

- the map is invalid: a missing or wrong key, an unknown or duplicate id, a `uses` that names something it may not use, two module paths inside each other;
- a module `path` is no directory;
- a source directory belongs to no module (it is no module path, lies in none and holds none);
- a diagram region is missing or differs from what `bdk arch render` would write.

The source directories are the matches of `sources`. Without `sources`, they are the directories next to each module: a module at `src/cart` makes every directory directly under `src/` a source directory, so a new `src/search` fails the check until the map has it. A module at the top level adds none, so the root's own directories are not required by default. A glob segment such as `*` skips directories whose names start with a dot.

Without an architecture doc, or with a doc that holds no map, the check has nothing to do and passes.

**In every check run.** `bdk check prepare` adds `bdk arch check` as the lint item `bdk-arch` whenever the architecture doc exists, at every check point, next to the project's own `tools.lint` items ([ADR-0011](../../adr/0011-checks-only-through-bdk-check.md)). It runs as the launcher's path, so the `Bash(*/bin/bdk *)` rule `/bdk:setup` adds covers it; a red map is a red check like any other.

## Import conformance

Whether the real imports keep to the map's `uses` is checked by the stack's own tool, run as a `tools.lint` item: dependency-cruiser for TypeScript and JavaScript, import-linter for Python, go-arch-lint for Go; ArchUnit and ArchUnitNET run inside the test suite. `/bdk:setup` writes the item when the project has the tool configured, and proposes the tool in its report when the stack has one and the project does not use it yet. Its rules mirror each module's `uses`.

## Sources

- `plugins/bdk/src/arch/`: the `bdk arch` commands; `domain/map.ts` (the map), `domain/diagrams.ts` (the diagrams and regions), `domain/coverage.ts` (source directories).
- `plugins/bdk/src/check/domain/builtin.ts`: the built-in lint items of `bdk check prepare`.
- `plugins/bdk/skills/setup/references/stacks.md`, "Import conformance".
