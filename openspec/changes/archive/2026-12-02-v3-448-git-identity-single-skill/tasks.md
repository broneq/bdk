## 1. One skill

- [x] 1.1 Move `skills/{use,status,profile-add}/SKILL.md` to `skills/git-identity/references/<action>.md` with `git mv`, drop their frontmatter, rewrite `/git-identity:<action>` to `/git-identity <action>` and take each action's argument from the word after the action
- [x] 1.2 Write `skills/git-identity/SKILL.md`: frontmatter (union of `allowed-tools`, `disable-model-invocation`, `argument-hint`), dispatch on the first argument, the shared sections Profiles, Bindings and Checking a gh login; point the references at them instead of repeating them
- [x] 1.3 Run `skill-check --strict` on the repository and on a copy of the skill directory outside it (claude-code and `--portable`)
- [x] 1.4 Try it in scratch projects: as a plain skill in `.claude/skills/` (`/git-identity`, `/git-identity status`) and with `claude --plugin-dir` (`/git-identity:git-identity status`, `use` of a missing profile)

## 2. References to the old names

- [x] 2.1 Plugin `README.md` (install as a plain skill, usage, actions table, limitations) and `.claude/CLAUDE.md` (the skill works without the plugin); the hook and its test name no skill, so they stay

## 3. Docs

- [x] 3.1 `docs/guide/install.md`: git-identity as a plain skill and its two command forms; no Concepts page or diagram describes git-identity. Run `pnpm docs:reference` (`docs/reference/git-identity.md`)
- [x] 3.2 Test first, then fix `scripts/docs-reference/render.ts`: a skill named after its plugin gets the anchor `<name>-skill`, since the page title takes `<name>` and `vitepress build` fails on the duplicate (design D8); run `pnpm --filter @bdk/docs docs:build`

## 4. Gates

- [x] 4.1 Acceptance signal: one skill with three references under `plugins/git-identity/skills/`; `git grep` finds no `/git-identity:use|status|profile-add` in `plugins/` or `docs/` outside changelogs
- [x] 4.2 `pnpm check`, `pnpm build`, `pnpm exec claude plugin validate .claude-plugin/marketplace.json --strict` and `plugins/git-identity --strict`, `openspec validate v3-448-git-identity-single-skill --strict`, `openspec validate --specs --strict`
