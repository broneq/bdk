# BDK - Broneq Dev Kit

BDK is a set of [Claude Code](https://code.claude.com/docs) plugins. The main one, `bdk`, takes an idea to a reviewed pull request: you describe what you want, and BDK writes the intent into an issue in your tracker, designs it, plans it, builds it, checks the product as a user would, and opens a pull request. The issue holds the spec of the change; your project's ADRs, glossary and C4 architecture docs say how the product works today, and every stage keeps them current. Every stage writes files you can read, and every stage can stop for your decision or run on its own.

**Documentation: https://broneq.github.io/bdk/**

## Quick start

You need Claude Code, Node.js 22.18.0 or later, git and the GitHub CLI (logged in); the [install guide](https://broneq.github.io/bdk/bdk/guide/install) says why and how to check each.

In Claude Code, in your project:

```text
/plugin marketplace add broneq/bdk
/plugin install bdk@bdk
```

Restart Claude Code, then:

```text
/bdk:setup
/bdk:design "users can export the order list as CSV"
```

`/bdk:setup` configures the project once. A Change starts from an issue or an intent: `/bdk:plan #42` plans an issue that states its acceptance criteria, `/bdk:design #42` or `/bdk:design "<intent>"` designs a vague issue or an idea first. Each stage is a command of its own, `/bdk:design`, `/bdk:plan`, `/bdk:execute`, `/bdk:auto-review`, `/bdk:close`, and each ends by naming the next one: you read what it produced and start the next stage yourself.

## The plugins

Each plugin installs and works on its own (`/plugin install <name>@bdk`). You need `bdk` for the workflow; the others are optional.

| Plugin | What it gives you |
|---|---|
| [`bdk`](https://broneq.github.io/bdk/bdk/guide/) | The workflow from an idea to a pull request, plus `/bdk:debug` for bugs, `/bdk:pr-review` for any open pull request and `/bdk:diagnose-run` for where a finished run spent its time and money |
| [`bdk-craft`](https://broneq.github.io/bdk/bdk-craft/) | Engineering skills Claude picks up by itself: test-driven development, debugging, refactoring, testing strategy, Mermaid diagrams |
| [`bdk-explain`](https://broneq.github.io/bdk/bdk-explain/) | `/bdk-explain:explain` answers a question about your code, a flow or a concept with an interactive HTML page in your browser |
| [`bdk-skill-kit`](https://broneq.github.io/bdk/bdk-skill-kit/) | A deterministic validator and authoring guidance for Agent Skills and subagent files |
| [`git-identity`](https://broneq.github.io/bdk/git-identity/) | Binds a project to one GitHub account and one commit identity, so every `gh` call and commit in it uses the right one |
| [`capitan`](https://github.com/broneq/capitan) | Turns a session into an orchestrator that delegates every task to its own agent, git worktree and Herdr workspace |

## Documentation

The [site](https://broneq.github.io/bdk/) has a section per plugin, linked in the table above. For `bdk`:

- [Guide](https://broneq.github.io/bdk/bdk/guide/): what it is, install, first run, one idea to a pull request, configuration, cost and footprint.
- [Concepts](https://broneq.github.io/bdk/bdk/concepts/workflow): what happens inside each stage, and why.
- [Reference](https://broneq.github.io/bdk/bdk/reference/): skills, agents, the `bdk` CLI, settings, hooks and rules, generated from the plugin sources.

The same pages are in [`docs/`](docs/) in this repository, next to the architecture decisions ([`docs/adr/`](docs/adr/)), which are not on the site.

## BDK v2

BDK v2 lives at tag [`v2.7.0`](https://github.com/broneq/bdk/tree/v2.7.0); its documentation is the [README at that tag](https://github.com/broneq/bdk/blob/v2.7.0/README.md).

## Contributing

How the repository works, how to build and test it and how a change gets in: [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
