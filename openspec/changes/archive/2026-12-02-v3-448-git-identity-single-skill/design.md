## Context

`plugins/git-identity/` holds three user-only skills (`use`, `status`, `profile-add`), a `SessionStart` hook (`hooks/session-start.mjs`) and no build. Installed as a plugin, Claude Code names a skill `/<plugin>:<directory>` (https://code.claude.com/docs/en/plugins/components.md, "Skills"); installed as plain skills by the `skills` CLI, the three lose the `git-identity:` prefix. `release-please-config.json` sets `bump-minor-pre-major: true` for git-identity, at `0.2.0`.

## Decisions

### D1. One skill that dispatches on its first argument

`skills/git-identity/SKILL.md` reads the action from the first word of `$ARGUMENTS` and follows `references/<action>.md`. One name, `git-identity`, cannot collide with a generic skill, and one entry is all a session loads up front.

Alternatives: three skills renamed `git-identity-use` and so on - lost because they still cost three entries in every session and three names in the slash menu; plugin `commands/` - lost because plain-skill installs carry only skills, and commands are the older format.

### D2. Shared facts in SKILL.md, workflows in references

`SKILL.md` holds what more than one action needs: the paths of the registry and of a profile's files, the registry format, the two `env` keys of a binding and that it takes effect after a restart, and the gh login check. Each workflow moves to `references/<action>.md` with its text kept, pointing at the `SKILL.md` section where it used to repeat a shared fact. The model reads only the workflow of the action it runs (progressive disclosure), so the per-call context stays close to what one old skill cost.

Alternatives: the three workflows inline in `SKILL.md` - lost because every call would load all three (about 11 KB); shared facts repeated in each reference - lost because the registry format then lives in two places that can drift.

### D3. Frontmatter: the union, still user-only

`disable-model-invocation: true` stays: none of the three actions ran on its own before. `allowed-tools` is the union `Read Write Edit Bash AskUserQuestion`; `status` gains write tools it never uses, and its workflow still says it is read-only and never changes a file. `argument-hint` lists the three forms.

Alternatives: the narrowest set (`Read Bash`) - lost because `use` and `profile-add` would then prompt for every write.

### D4. One layout for the plugin and the plain skill

The skill names no `${CLAUDE_PLUGIN_ROOT}` path and links its references relatively, which both a plugin and a plain skill resolve from the skill directory. The workflows write the plain form `/git-identity <action>`; `SKILL.md` tells the model the plugin form `/git-identity:git-identity <action>` and to answer in the form the user invoked (a run of `status` from the plugin had pointed at `/git-identity use private` before that line). The `SessionStart` hook stays: `use` mentions it only as what reports the binding when the plugin is installed.

The plugin keeps the doubled name `/git-identity:git-identity`. Alternatives: a `SKILL.md` at the plugin root, which Claude Code loads as the plugin's single skill - lost because `skills add .../plugins/git-identity` would then vendor the whole plugin directory (hooks, tests, README) as the skill; a plugin skill under another directory name (`skills/run/`) - lost because the plain install takes its name from the directory and would be `/run`.

### D5. 1.0.0 through a `Release-As` footer

With `bump-minor-pre-major: true`, release-please bumps a breaking change at `0.2.0` to `0.3.0`, not `1.0.0`. The commit carries `BREAKING CHANGE:` (for the changelog and the reader) and `Release-As: 1.0.0`, the footer release-please reads to set the next version of the component whose path the commit touches; the commit touches only `plugins/git-identity/` among the release-please packages. The repository squash-merges with the commit messages as the body, so a one-commit pull request keeps both footers. The release runs from `main` only, so 1.0.0 appears when `staging/v3` reaches `main`.

Alternatives: dropping `bump-minor-pre-major` from the git-identity package - lost because it changes the configuration for one release and leaves no trace in the commit of why the version jumped; a manual edit of `plugin.json` - lost because release-please owns `version` (ADR-0002).

### D6. No eval case

The rule "a skill is built or rewritten with /skill-creator, its eval case its own step" targets new behaviour. Here each action's workflow is kept as it was; what changed is packaging and dispatch, and those are checked without a paid suite: `skill-check --strict` on the plugin and on a copy outside the repository, `claude plugin validate --strict`, and a hand run in scratch projects. git-identity has no eval suite, and adding one would need eval grants in `tests/eval-suites.test.ts` for a plugin whose actions write to the user's home directory.

Hand runs (Claude Code with `--model sonnet`, scratch git repositories, read-only actions): as a plain skill in `.claude/skills/`, `/git-identity` listed the three actions and asked ($0.03), `/git-identity status` reported no binding and the registry's profile ($0.05); with `--plugin-dir`, `/git-identity:git-identity status` ($0.04, twice: before and after the D4 line), and `/git-identity:git-identity use nosuchprofile` said the profile does not exist and wrote nothing ($0.04). Total about $0.21, under a minute of machine time each.

### D7. The portable profile does not apply

`skill-check --portable` admits only the six Agent Skills standard fields and reports `argument-hint` and `disable-model-invocation`. The `skills` CLI installs into `~/.claude/skills`, which Claude Code reads, so the claude-code profile is the contract; the two fields stay because the issue keeps their semantics.

### D8. A skill named after its plugin gets the Reference anchor `<name>-skill`

The Reference generator anchors each skill entry with the skill's name, and the page title `git-identity - the git-identity plugin` renders as an h1 whose id is `git-identity` (`docs/.vitepress/page-title.ts` keeps only the part before " - "). VitePress fails the build on the duplicate id (seen in the `docs` job of PR CI). `scripts/docs-reference/render.ts` now anchors a skill whose name equals its plugin's as `<name>-skill`; every other anchor stays as it was, so no existing link changes.

Alternatives: changing the page title - lost because every plugin page follows the "<plugin> - the <plugin> plugin" form; dropping the user-defined anchor and letting VitePress slug the heading - lost because every other entry has a stable, short anchor that links rely on.

## Risks / Trade-offs

- Users of the old names get "unknown skill" until they learn the new form; the README, the Guide and the Reference name it, and release notes carry the `BREAKING CHANGE:` footer.
- `status` holds write tools in its frontmatter; its workflow text is the only guard, as it was for `use` and `profile-add` before.
