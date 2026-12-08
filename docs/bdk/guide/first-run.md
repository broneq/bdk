# Set up a project - one run of /bdk:setup

Every BDK command reads the project's configuration first. Until a project has one, the commands stop with `BDK not configured: run /bdk:setup`, and the session-start hook shows the same line. Open Claude Code in the project's root and run:

```text
/bdk:setup
```

## What setup does

1. **Maps how the project runs.** A `bdk:explorer` agent (`/bdk:explore-project`) reads your rules and hooks (`CLAUDE.md`, `AGENTS.md`, `.claude/rules/`, `.claude/settings.json`), every manifest, the wrapper scripts around your tests, the test and E2E configs with the setup that starts a server, the CI workflows, the folders tools skip and the scripts with side effects, on any mix of languages, and writes `.bdk/runs/setup/project-map.md`. Setup itself runs on `opus`.
2. **Reads the project.** The map, manifests, lockfiles, scripts and the configs they name: the languages, the test, lint and build commands, each with the check points it runs at (`when`: after each plan part, after each wave, in review), plus an item on the changed files (`{files}`) when the tool takes a list of files; in a repository of several packages, each check also gets the `paths` of its package, and how to start the product so BDK can use it as a user would. A suite that runs through a wrapper (`scripts/run-e2e.sh`, `pnpm test:e2e`) gets the wrapper, never the bare runner, and a `timeout` when the wrapper's budget is over ten minutes; an E2E suite that starts the server itself gives the E2E `start`, so BDK starts the product the way your tests do. A tool setup leaves out, such as a `build` that deploys or a load test, gets a line in the report with the reason.
3. **Asks only what it cannot settle.** For example two test commands competing, no lint command found, a dev server port the files do not name, or the issue tracker when it is not GitHub and how to use it. All questions come in one go, the recommended answer first.
4. **Writes `.bdk/settings.yaml`** with what it found, the issue tracker included (`tracker`; on GitHub it is read from the `origin` remote), the ADR directory, architecture doc and glossary your project already keeps somewhere other than the defaults (`docs`; [living documentation](/bdk/concepts/living-docs)), and nothing else; every other key keeps its default. Then it runs `bdk config check` until the file is valid.
5. **Adds permission rules** to `.claude/settings.json`, so the stages can run `bdk`, `git`, `gh` and your project's commands without asking each time. Claude Code asks you to approve this write, and applies the rules only in a project folder you trusted (the dialog Claude Code shows the first time you open the folder).
6. **Keeps run files out of git:** `.bdk/runs/` and `.bdk/settings.local.yaml` go into `.gitignore`; `.bdk/settings.yaml` stays tracked, so the team shares it. A BDK v2 project ignored all of `.bdk/`: setup removes that rule and says so in its report, and gives whatever else that rule hid under `.bdk/` an ignore line of its own, so nothing new shows up in `git status`.
7. **Reports where you will answer questions.** It runs `npx -y lavish-axi --version`: when it works, review triage comes as a Lavish page in the browser, and so do design questions when you ask for a page; otherwise triage comes as `AskUserQuestion` in the terminal, and the report says why: `npx` fetches Lavish from the npm registry on first use, so it needs registry access or an install with `npm install -g lavish-axi`. Setup installs nothing for it.

Setup runs none of your project's commands (no test, build or dev script; only a Playwright install you agree to) and commits nothing: review the files and commit them yourself.

A typical result for a TypeScript web app:

```yaml
# BDK project settings. Resolved values with their origins: bdk config show
languages: [typescript]
tools:
  test:
    - id: vitest
      command: pnpm test
      when: [wave, review]
    - id: vitest-related
      command: pnpm vitest related --run {files}
      paths: ["**/*.ts"]
      when: [part]
  lint:
    - id: eslint
      command: pnpm lint
      when: [review]
    - id: eslint-changed
      command: pnpm eslint {files}
      paths: ["**/*.ts"]
      when: [part]
  build:
    - id: vite
      command: pnpm build
      when: [review]
  e2e:
    - id: web
      start: pnpm dev
      ready: http://localhost:5173
      driver: browser
```

Each check item says with `when` at which point it runs: the `{files}` items on the files each plan part changed, the main test suite after each wave of execute, the lint and the build in review ([configuration](/bdk/guide/configuration#a-web-app-with-a-browser-e2e-check)). Every key is described in the [settings reference](/bdk/reference/settings), for example [`tools.e2e`](/bdk/reference/settings#tools-e2e).

## Check the result

The `bdk` command line ships inside the plugin and is on the `PATH` of Claude Code's Bash tool, not of your own terminal. Ask Claude to run it:

```text
run bdk config show
```

It prints every value with the layer it came from (`default`, `global`, `project` or `local`). `bdk config check` lists problems by file and key.

## Run setup again

- **Change one thing:** `/bdk:setup add the e2e entry` changes only that, and keeps everything else.
- **After a plugin update:** `/bdk:setup` keeps every value you set, detects only the groups that are still empty and the rules and files still missing, and rewrites a check item that still holds the removed `scoped` into two items with `when`.
- **Coming from BDK v2:** setup reads `.bdk/settings.json` as a hint and asks before it deletes any v2 file.

## Without an E2E entry

A library or a project with nothing to start has no `tools.e2e`. BDK then skips the E2E check and reviews code, tests and spec conformance only; setup says so in its report. Add an entry later with `/bdk:setup add the e2e entry`.

Next: [take one idea to a pull request](./workflow.md).
