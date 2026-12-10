# Overview - the bdk plugin takes an idea to a reviewed pull request

BDK (Broneq Dev Kit) is a set of [Claude Code](https://code.claude.com/docs) plugins. The main one, `bdk`, gives Claude Code a workflow for changing a project: you describe what you want, and BDK writes down the intent, designs it, plans it, builds it, reviews it as a user of the product would, and opens a pull request. Every stage writes files you can read, and every stage can stop for your decision or run on its own.

## Quick start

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

`/bdk:setup` configures the project once. `/bdk:design` opens a Change from the intent and designs it. An issue that already states its acceptance criteria goes straight to the plan: `/bdk:plan #42`. Each stage ends by naming the next command (`/bdk:plan`, `/bdk:execute`, `/bdk:auto-review`, `/bdk:close`), and you start it when you are happy with what the stage produced. The rest of this Guide explains each step; new words are in the [glossary](/bdk/concepts/glossary).

## The other plugins

`bdk` is the workflow plugin of BDK. The other plugins ([`bdk-craft`](/bdk-craft/), [`bdk-explain`](/bdk-explain/), [`bdk-skill-kit`](/bdk-skill-kit/), [`git-identity`](/git-identity/)) each install and work on their own; none of them is needed for the workflow. The same marketplace also lists [`capitan`](https://github.com/broneq/capitan), documented in its own repository.

## How a change flows

```mermaid
flowchart TB
  I(["an intent or a vague issue"]) --> D["/bdk:design"]
  IS(["an issue with acceptance criteria"]) --> PL["/bdk:plan"]
  D --> PL
  PL --> E["/bdk:execute"]
  E --> R["/bdk:auto-review"]
  R --> C["/bdk:close"]
  C --> PR(["pull request"])
```

Each box is a command you run yourself, one at a time: running the next one is your approval of the one before. `/bdk:design` and `/bdk:plan` open the Change themselves when you give them an issue or an intent: the cheap `/bdk:intake` block copies the issue and its acceptance criteria word for word into the run files first. The [workflow page](./workflow.md) walks through one change; [Concepts](/bdk/concepts/workflow) explains what happens inside each stage.

## What makes it different

- **It checks the product, not only the code.** Each Change's scenarios become tests, and the review starts your product and uses what the proposal promised as a user would, including the ways a user can get it wrong ([E2E checks](/bdk/concepts/e2e)), next to code review and your project's tests and linters.
- **It keeps the spec where the work is tracked.** The spec of each Change lives on its issue: the proposal, the acceptance scenarios and the key decisions in one comment, the plan in another, the issue's body left as you wrote it, and the issue closed with the pull request, while the acceptance tests and your ADRs say what the product does today ([tracker specs](/bdk/concepts/tracker-specs)).
- **It keeps your documentation current.** Your ADRs, glossary and C4 architecture docs say how the product works today: the design proposes what a Change does to them, publishing the design accepts it, and deterministic checks fail when the code leaves them behind ([living documentation](/bdk/concepts/living-docs)).
- **You choose how much it asks.** By default BDK asks you about open design decisions and review findings, and you start each stage; a few settings let it run unattended ([gates and budgets](/bdk/concepts/gates-and-budgets)).
- **Everything is a file.** A stage that stops can be run again and picks up where it left off ([run state](/bdk/concepts/run-state)).

## Where to go next

1. [Install](./install.md) the plugins.
2. [Set up a project](./first-run.md) with `/bdk:setup`.
3. [Take one idea to a pull request](./workflow.md).
4. [Change the configuration](./configuration.md) when the defaults do not fit.
5. Know [what a run costs and what it touches](./footprint.md).
6. [Diagnose a finished run](./diagnostics.md): where its time and money went.

This site documents BDK v3. For BDK v2 (`v2.7.0`), read the [v2 README](https://github.com/broneq/bdk/blob/v2.7.0/README.md).
