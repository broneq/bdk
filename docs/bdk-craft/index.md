# bdk-craft - engineering skills Claude picks up by itself

`bdk-craft` gives Claude Code five engineering skills. Each one encodes a process or a set of concrete choices that changes what the agent does, and each shipped only after an eval showed that effect over no plugin. They are plain skills, with no hooks, scripts or CLI, and they work without `bdk`.

## Install

```text
/plugin marketplace add broneq/bdk
/plugin install bdk-craft@bdk
```

## The skills

| Skill | What it changes |
|---|---|
| [`tdd`](./reference.md#tdd) | Red-green-refactor one behaviour at a time, with a failing test run before each piece of code |
| [`debugging`](./reference.md#debugging) | A failing reproduction test before the fix, the root cause named, the same defect searched elsewhere |
| [`refactoring`](./reference.md#refactoring) | Characterisation tests before the first edit, small steps with the tests run after each, odd behaviour reported instead of fixed |
| [`testing-strategy`](./reference.md#testing-strategy) | One job per test level, doubles only at owned boundaries, Test Data Builders, Page Objects, contract tests |
| [`mermaid-drawer`](./reference.md#mermaid-drawer) | Diagram type by relationship, at most 15 nodes, labelled edges, colours legible in light and dark themes |

## Use

You do not need to call them: Claude loads a skill when your request matches it, for example "add a CSV export, test-first" or "this test fails since yesterday". To start one yourself, type `/bdk-craft:<skill>` with your request:

```text
/bdk-craft:refactoring clean up the order mapper
```

Each skill's full description, the text Claude matches your request against, is in the [Reference](./reference.md).
