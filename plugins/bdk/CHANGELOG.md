# Changelog

## [5.0.0](https://github.com/broneq/bdk/compare/bdk--v4.0.0...bdk--v5.0.0) (2026-12-16)


### ⚠ BREAKING CHANGES

* **skills:** plan/verify-N.md is written by bdk:judge (judge-plan) from the share reports under plan/verify-N/; verify-plan writes a share report. A plan part needs a ## Pattern section and the parts of a wave may not list the same file (bdk plan check problems pattern and shared-file). bdk:judge runs on fable by default.
* **tracker:** `policy.gates.design` is removed from the settings (a settings file that sets it is invalid). `bdk tracker sync` no longer writes the issue body; `env/body-changed` and `issue.remote.md` are gone, replaced by `env/comment-changed`. `design/gate.md` and `debug/gate.md` are no longer read; `bdk tracker create` no longer writes issue.md.
* **skills:** /bdk:propose, source/proposal.md and explore/propose-recon.md are gone; the first stage of bdk run status is intake instead of propose; the local ## Proposal holds Intent, Acceptance and Binding for the plan instead of What changes, Out of scope and Impact.
* **skills:** /bdk:scenarios-draft and design/light.md are gone; bdk tracker split takes design "none" in place of "light"; bdk run status sends a Change without a design straight to the plan.
* **skills:** /bdk:run is gone; `bdk run status --change` is replaced by the positional `bdk run status [<change>]`, and its --json result no longer has file, mode, current, until or changes.

### Features

* **check:** opt-in bdk check run runs a check point in one call ([6ab5b1e](https://github.com/broneq/bdk/commit/6ab5b1e90d51e384189e2ec20ecc235e99892f31))
* **rules:** restore the draft 1 rules and admit rules by review ([c83a7de](https://github.com/broneq/bdk/commit/c83a7de4c7d9336c1a2e55f5f9aac96a25f04746))
* **run:** one run file per checkout so worktrees run their queues in parallel ([0f355a8](https://github.com/broneq/bdk/commit/0f355a88090af055a6fdac85e0e2676653478b56))
* **skills:** /bdk:show-summary opens the plan as one offline HTML page ([1c3a928](https://github.com/broneq/bdk/commit/1c3a928871898711d39875d6a2eb37bedbaad82e)), refs [#551](https://github.com/broneq/bdk/issues/551)
* **skills:** build the parts of a wave in parallel in one checkout ([7923584](https://github.com/broneq/bdk/commit/79235845a7fb2c02909d533cb5c4adeac7ea0760)), refs [#552](https://github.com/broneq/bdk/issues/552)
* **skills:** design explores prior art and building blocks; the explore index names its coverage ([87079f4](https://github.com/broneq/bdk/commit/87079f4fb6a4bf940779e5c0371f26e521660fa4)), refs [#549](https://github.com/broneq/bdk/issues/549)
* **skills:** rebuild /bdk:plan: explore check, reference patterns, judged verification shares ([44b6512](https://github.com/broneq/bdk/commit/44b6512b162a047549955c4f0b00a5bad122bcb9))
* **skills:** remove /bdk:propose: one intake, plan from a described issue, design from a vague one ([5224fab](https://github.com/broneq/bdk/commit/5224fab65295d9b2d26eaf8f6834ea47596b6d7d))
* **skills:** remove light design and scenarios-draft: design or straight to the plan ([49f1885](https://github.com/broneq/bdk/commit/49f1885320a0e33cf7b6c80ec2ba441994101937))
* **skills:** remove the /bdk:run autopilot; stages are started by the user ([1be9662](https://github.com/broneq/bdk/commit/1be96623f3576cd8ab9f5048b336dc99c48705cf)), refs [#543](https://github.com/broneq/bdk/issues/543)
* **skills:** rules checklist in the run state, filled at conform and checked at review ([22ecff9](https://github.com/broneq/bdk/commit/22ecff924f97dcd11992d4a1bf669f0b58b61d64)), refs [#542](https://github.com/broneq/bdk/issues/542) [#548](https://github.com/broneq/bdk/issues/548)
* **tracker:** publish design and plan as tracker comments; never rewrite the issue body ([077f64a](https://github.com/broneq/bdk/commit/077f64a16c447d9d93a1fe9f25a520f2045e280d)), refs [#547](https://github.com/broneq/bdk/issues/547)
* **tracker:** publish design, plan and review as GitHub issue artifacts ([f2a62a9](https://github.com/broneq/bdk/commit/f2a62a90bf5e29dd06b41ebdff7a658dbb776c62)), refs [#566](https://github.com/broneq/bdk/issues/566)


### Bug Fixes

* **skills:** keep every bdk skill description within Claude Code's skill listing ([208fb07](https://github.com/broneq/bdk/commit/208fb079f4fc723e5938f67910ebf638a6afda71)), refs [#529](https://github.com/broneq/bdk/issues/529)

## [4.0.0](https://github.com/broneq/bdk/compare/bdk--v3.1.0...bdk--v4.0.0) (2026-12-09)


### ⚠ BREAKING CHANGES

* **design:** /bdk:design-draft is renamed /bdk:design-architecture.

### Features

* **design:** design asks by grilling, frontier after frontier in the conversation ([98f95e2](https://github.com/broneq/bdk/commit/98f95e2f5e4d4fb272dfdb6fcced37e37a4c30a2)), closes [#525](https://github.com/broneq/bdk/issues/525)
* **design:** design the user experience before the architecture with design-ui ([9c45258](https://github.com/broneq/bdk/commit/9c45258f8e2abbc0ec18770c3a3de07a0a065799)), closes [#524](https://github.com/broneq/bdk/issues/524)
* **design:** map a Change with parallel explorers and index every explore file ([9100334](https://github.com/broneq/bdk/commit/9100334265af0bccfd17ce75de45fc009057ffb3))
* **design:** the designer asks an explorer for a follow-up, answered in explore/ ([9d85cf3](https://github.com/broneq/bdk/commit/9d85cf35478650c59ddb5af7597685b3fc406c27)), closes [#523](https://github.com/broneq/bdk/issues/523)
* **design:** weigh non-functional needs and give BDK-DP-8 the design stage ([913f5c7](https://github.com/broneq/bdk/commit/913f5c7459bc25b363882243015666c372af6c53)), closes [#522](https://github.com/broneq/bdk/issues/522)

## [3.1.0](https://github.com/broneq/bdk/compare/bdk--v3.0.0...bdk--v3.1.0) (2026-12-07)


### Features

* **design:** a sub-issue may run a design of its own ([1c7f06d](https://github.com/broneq/bdk/commit/1c7f06dcf39906a2b7663ac1ef36dee46080a67e)), closes [#512](https://github.com/broneq/bdk/issues/512) [#506](https://github.com/broneq/bdk/issues/506)
* **design:** light design for a Change with nothing open ([96919b8](https://github.com/broneq/bdk/commit/96919b87b9aec39bce63599ec4cc1308926fce5e)), closes [#510](https://github.com/broneq/bdk/issues/510) [#506](https://github.com/broneq/bdk/issues/506)
* **design:** revise before the gate without a verifier pass ([aaf012a](https://github.com/broneq/bdk/commit/aaf012ae0b850038c6ece84091d77b1c0a32bf24)), closes [#506](https://github.com/broneq/bdk/issues/506) [#511](https://github.com/broneq/bdk/issues/511)
* **run:** stale reports and gates by input hash ([0f1f0bc](https://github.com/broneq/bdk/commit/0f1f0bc8a4387835544757d632727b9d618fe6a0)), closes [#506](https://github.com/broneq/bdk/issues/506) [#507](https://github.com/broneq/bdk/issues/507)
* **run:** stop each Change after a chosen stage with --until ([d5be2c9](https://github.com/broneq/bdk/commit/d5be2c9468c417c9c063028e5a7e913a13fd960c)), closes [#506](https://github.com/broneq/bdk/issues/506) [#509](https://github.com/broneq/bdk/issues/509)
* **tracker:** check issue.md format and AC edits outside BDK ([00f552d](https://github.com/broneq/bdk/commit/00f552d15396c5b2df1394fff63fb4d6fa1c3722)), closes [#506](https://github.com/broneq/bdk/issues/506) [#508](https://github.com/broneq/bdk/issues/508)

## [3.0.0](https://github.com/broneq/bdk/compare/bdk--v2.7.0...bdk--v3.0.0) (2026-12-04)


### ⚠ BREAKING CHANGES

* **check:** `bdk check plan` is now `bdk check prepare`.
* **run:** a run directory written before this change has gate files and verifier reports with a `Gate: approved` / `Verdict:` first line; bdk run status now rejects them until they are rewritten with the frontmatter.
* **skills:** the --json result of bdk adr status is now {issue, records[], index, written} instead of one record.
* **skills:** bdk openspec install is removed; projects no longer need openspec/; the run status step `archive` is gone; Changes created by earlier versions under openspec/changes/ are not read.
* **check:** `bdk check run` is removed; use `bdk check plan`, run each printed line, then `bdk check record`. checks/<id>.json moves to version 3.
* **execute:** the plan part key `isolation` is gone; `bdk plan check` reports a part that still holds it as a `frontmatter` problem, and its output loses the isolation field and the `overlap` and `shared-not-alone` checks. /bdk:resolve-conflict is removed (its wave repair is now /bdk:repair-wave). implement-part and conform-part lose `--workdir`. `execution.max-parallel` limits read-only agents only. An execute run started with an earlier BDK that left part worktrees or `bdk/<change>/part-*` branches is not resumed from them; finish or discard it before upgrading.
* **bdk:** e2e-check writes <process>--<path>.md instead of <scenario>.md, its findings point at proposal.md instead of the spec delta, and the skip reason "the Change has no spec scenarios" is gone.
* **bdk:** tools items lose `scoped`; put `{files}` into the command of a second item with `when: [part]`. The check result file is version 2.
* **bdk:** .bdk/rules/ is no longer read, and rules.disabled is removed: declare project rules under rules in .bdk/settings.yaml and switch a rule off with rules.<id>.enabled: false.
* **bdk:** models.<role> no longer takes a model string. Rewrite `models.implementer: opus` as `models.implementer.model: opus`; bdk config check names each key to change.
* **bdk:** the session start context no longer names `bdk config show`, `bdk --help` or the `hooks.subagent-git` guard; the CLI moves to the skill of #286 and the guard's deny reason carries the rule.
* **bdk:** the review round record is review/round-N/review.md; a run directory holding only report.md has no finished round.
* **bdk:** tools.e2e[].browser no longer accepts chrome-devtools-axi; remove the field to use Playwright.
* **plugins:** the bdk marketplace entry installs plugins/bdk from the release branch instead of the v2.7.0 tag; until the first bdk--v* release is published, installing bdk@bdk fails.

### Features

* **adr:** bdk adr commands, ADR frontmatter and layout, reworked /bdk:adr ([a674ceb](https://github.com/broneq/bdk/commit/a674ceba30d126f34ea0463ae4bba122acca13b4)), closes [#461](https://github.com/broneq/bdk/issues/461)
* **arch:** module map of the C4 docs, generated ELK diagrams and bdk arch check ([312566e](https://github.com/broneq/bdk/commit/312566e2d37e7e7cbcc58dbaa6a0c8bbc0425942)), closes [#463](https://github.com/broneq/bdk/issues/463)
* **bdk:** add /bdk:auto-review, the review-round lead and plan-fixes ([f239222](https://github.com/broneq/bdk/commit/f2392226cf5661fc3a1a6ffa275f3eb32415cbc4))
* **bdk:** add /bdk:auto-review, the review-round lead and plan-fixes ([328b278](https://github.com/broneq/bdk/commit/328b2782d3e3a1a60c241fc2fa2c564024667cca))
* **bdk:** add /bdk:debug and the diagnose-bug block ([9026bf0](https://github.com/broneq/bdk/commit/9026bf0e7492649592c0fd62b114e3a3907c158c))
* **bdk:** add /bdk:debug and the diagnose-bug block ([d66b2b0](https://github.com/broneq/bdk/commit/d66b2b0b3e4bbf9c3158a54f4b3f121821534f43))
* **bdk:** add /bdk:execute, the execute lead and resolve-conflict ([681fc62](https://github.com/broneq/bdk/commit/681fc62064741f3da0284b56e52897024b2895ca))
* **bdk:** add /bdk:execute, the execute lead and resolve-conflict ([49ba280](https://github.com/broneq/bdk/commit/49ba2803f67ece0767fbe5cf2e2f937183827089))
* **bdk:** add /bdk:pr-review and the pr-review-round lead ([5732507](https://github.com/broneq/bdk/commit/5732507d644cfef3d6914d4fe0cb2512d85ccaad))
* **bdk:** add /bdk:pr-review and the pr-review-round lead ([c4a7d1f](https://github.com/broneq/bdk/commit/c4a7d1fa6c550e5be499aa96ec3841c584f80037)), closes [#205](https://github.com/broneq/bdk/issues/205)
* **bdk:** add /bdk:propose to open a Change from an intent or issue ([4de5ccc](https://github.com/broneq/bdk/commit/4de5ccc9a5eaac28e91a4d5dc7e963771ed30dd1))
* **bdk:** add /bdk:propose to open a Change from an intent or issue ([e3dd65b](https://github.com/broneq/bdk/commit/e3dd65bcb01690ccf77add6a4f2ae16210e314cc))
* **bdk:** add /bdk:run, the autopilot over a queue of Changes ([0e99810](https://github.com/broneq/bdk/commit/0e99810b3fc4f368571dc39bfa2f6b71c5848520))
* **bdk:** add /bdk:run, the autopilot over a queue of Changes ([102d73a](https://github.com/broneq/bdk/commit/102d73a2d5f575e296eac15772693793adb3a9dd))
* **bdk:** add /bdk:setup and bdk openspec install ([75f27f3](https://github.com/broneq/bdk/commit/75f27f3f5020daeabc2040903a8d5e315cddd6e4))
* **bdk:** add /bdk:setup and bdk openspec install ([d511e83](https://github.com/broneq/bdk/commit/d511e834fd8419f1626eadf500b8110e16b9ba84))
* **bdk:** add bdk check run for configured test, lint and build checks ([c8f21b4](https://github.com/broneq/bdk/commit/c8f21b4e2a68b9883fd8cc0f75c001b155f6926f))
* **bdk:** add bdk check run for configured test, lint and build checks ([d2ec9e8](https://github.com/broneq/bdk/commit/d2ec9e8712b6e4b7b958ad71c52688569e8d5b62)), closes [#183](https://github.com/broneq/bdk/issues/183)
* **bdk:** add bdk config show, check and set over three layers ([268a4bb](https://github.com/broneq/bdk/commit/268a4bbeb94396775f6ade6e269e8b18f939af5d))
* **bdk:** add bdk config show, check and set over three layers ([d0bbe28](https://github.com/broneq/bdk/commit/d0bbe28820ab5d2a9934e7e0d5c0b82e85980898))
* **bdk:** add bdk git scope and groups for review rounds ([53546a5](https://github.com/broneq/bdk/commit/53546a59ff782ad5ff3ca7babecf46482b526da0))
* **bdk:** add bdk git scope and groups for review rounds ([f812ad4](https://github.com/broneq/bdk/commit/f812ad43ba392960b8894695a3322b573f799751))
* **bdk:** add bdk plan check for part limits, cycles and waves ([430a8e9](https://github.com/broneq/bdk/commit/430a8e98ae1ca8be719fae40adcd0fcfd82659cd))
* **bdk:** add bdk plan check for part limits, cycles and waves ([445a54c](https://github.com/broneq/bdk/commit/445a54c1d3ff474b1d15a4ea7b7c01305c3cdd75)), closes [#185](https://github.com/broneq/bdk/issues/185)
* **bdk:** add bdk run status ([605e92a](https://github.com/broneq/bdk/commit/605e92a3ff5292cee6e8955802b336b5429cd5d5))
* **bdk:** add bdk run status ([023071a](https://github.com/broneq/bdk/commit/023071a1e2e897fa27c43a10d9b65a08d49e21c3)), closes [#188](https://github.com/broneq/bdk/issues/188)
* **bdk:** add commit and adr tool skills ([43c84c9](https://github.com/broneq/bdk/commit/43c84c965963d789f27ddf2e97627f27b97bbdaf))
* **bdk:** add commit and adr tool skills ([9a3460e](https://github.com/broneq/bdk/commit/9a3460ef39c2d9ae3df22fe71705cdeb66d0efb9))
* **bdk:** add e2e-check block and e2e-tester agent ([85eba65](https://github.com/broneq/bdk/commit/85eba65f43e4270bbe8cd9fb7874d5a0b3ddad9d))
* **bdk:** add e2e-check block and e2e-tester agent ([0189606](https://github.com/broneq/bdk/commit/0189606d73ed529f3433ac193658e08e8bdc63dc)), closes [#194](https://github.com/broneq/bdk/issues/194)
* **bdk:** add plan-draft and verify-plan blocks with the bdk:verifier agent ([94bff75](https://github.com/broneq/bdk/commit/94bff75701cb24dcf1fa5b45a642b1e2a0f2e65b))
* **bdk:** add plan-draft and verify-plan blocks with the bdk:verifier agent ([b0eacf7](https://github.com/broneq/bdk/commit/b0eacf7fc70b00b31228b4cc4625871eda7bbfca))
* **bdk:** add review-group, review-integration and judge blocks ([75a0241](https://github.com/broneq/bdk/commit/75a02416b6e0ed1b773b8e81101fb46428152bcb))
* **bdk:** add review-group, review-integration and judge blocks ([c029a86](https://github.com/broneq/bdk/commit/c029a8690a7a86cb371441e8eb8b0b31141033e7))
* **bdk:** add SessionStart hook and subagent-git guard ([ea5e099](https://github.com/broneq/bdk/commit/ea5e099cada35e7a1769cc68a8f0bf6c8f96e819))
* **bdk:** add SessionStart hook and subagent-git guard ([85e0f2a](https://github.com/broneq/bdk/commit/85e0f2ae29d09730b3d776f15f71a88d30aa6d4c))
* **bdk:** add the /bdk:close orchestrator ([056ccbe](https://github.com/broneq/bdk/commit/056ccbe2ded5d957e4780b32e6e68d10871f8aae))
* **bdk:** add the /bdk:close orchestrator ([da94882](https://github.com/broneq/bdk/commit/da94882071546fc8c26e45878d5810a0fbcf4685))
* **bdk:** add the /bdk:design orchestrator ([88f36ec](https://github.com/broneq/bdk/commit/88f36ecd2d954d8e2765add66b1e507a8f9cd1e5))
* **bdk:** add the /bdk:design orchestrator ([ed5e5b5](https://github.com/broneq/bdk/commit/ed5e5b5f067011b9d71d5144c2762b1db78bc66d)), closes [#198](https://github.com/broneq/bdk/issues/198)
* **bdk:** add the /bdk:plan orchestrator ([c56673a](https://github.com/broneq/bdk/commit/c56673ab088a531176bfd69b30e920ae99cc7a4a))
* **bdk:** add the /bdk:plan orchestrator ([813cc8f](https://github.com/broneq/bdk/commit/813cc8f06deae41147f9951008733af4d8cf3fc7)), closes [#199](https://github.com/broneq/bdk/issues/199)
* **bdk:** add the design blocks explore, design-draft and verify-design ([d70be9b](https://github.com/broneq/bdk/commit/d70be9b7ac0c41b75d55cdec0de6481f81f22543))
* **bdk:** add the design blocks explore, design-draft and verify-design ([e257eda](https://github.com/broneq/bdk/commit/e257eda5a7c6d71762acdb0abdf3326a08b139de))
* **bdk:** add the findings event log of a review round ([70d13c5](https://github.com/broneq/bdk/commit/70d13c5319959762ff4f96e60983c29665b369ac))
* **bdk:** add the findings event log of a review round ([d1906b6](https://github.com/broneq/bdk/commit/d1906b6e05c152f6d249a305fcbbca97e4e96b14))
* **bdk:** add the implement-part and conform-part execute blocks ([2a596d9](https://github.com/broneq/bdk/commit/2a596d95a5126aa7dd02f44da6701825d82991d2))
* **bdk:** add the implement-part and conform-part execute blocks ([107899b](https://github.com/broneq/bdk/commit/107899b9c18a98b15f3d375af886fd2051d60c58)), closes [#192](https://github.com/broneq/bdk/issues/192)
* **bdk:** add the rule pack and bdk rules for ([f764345](https://github.com/broneq/bdk/commit/f76434565b5d922b6691ac34123fd6ffd4f5bfdb))
* **bdk:** add the rule pack and bdk rules for ([5a7c82d](https://github.com/broneq/bdk/commit/5a7c82d8a80b5a0d67593092f41015b8d12d96cd)), closes [#184](https://github.com/broneq/bdk/issues/184)
* **bdk:** add the spec-conformance block on the bdk:verifier agent ([c75b9c2](https://github.com/broneq/bdk/commit/c75b9c23da6d24b5713ff6c5f8352fabb2086349))
* **bdk:** add the spec-conformance block on the bdk:verifier agent ([06893ca](https://github.com/broneq/bdk/commit/06893ca3f5bf716a9f4b35261fea66b4a2a630a8)), closes [#196](https://github.com/broneq/bdk/issues/196)
* **bdk:** add the triage block ([63a44ec](https://github.com/broneq/bdk/commit/63a44eced43b5cf354fa1c852238be9e359b6e4f))
* **bdk:** add the triage block ([af7639d](https://github.com/broneq/bdk/commit/af7639db5e09dbabeeb3922a5d3a8fefb2e970d2))
* **bdk:** derive the E2E check from the proposal ([613ddb5](https://github.com/broneq/bdk/commit/613ddb583a148622f503a24d2e3b5f30ddbb8d60)), closes [#321](https://github.com/broneq/bdk/issues/321)
* **bdk:** drive the e2e-check browser with Playwright ([24b168e](https://github.com/broneq/bdk/commit/24b168e21252fb75494c75586726411367ad0a53)), closes [#267](https://github.com/broneq/bdk/issues/267)
* **bdk:** give each scoped check only the files its paths match ([4b6453d](https://github.com/broneq/bdk/commit/4b6453d3dd2d1abb926d003b54cbb73b1e3a605e))
* **bdk:** give each scoped check only the files its paths match ([5e4100f](https://github.com/broneq/bdk/commit/5e4100f06140bfcf536c45af8491f06963c3f443)), closes [#275](https://github.com/broneq/bdk/issues/275)
* **bdk:** give the main session the BDK process at session start ([0986a12](https://github.com/broneq/bdk/commit/0986a121d906341b2f81b7e15300d45b29206345))
* **bdk:** model and effort per agent role, designer and planner agents ([c33c05c](https://github.com/broneq/bdk/commit/c33c05c1bfce292d405c65ac19a50c648978274d))
* **bdk:** models.&lt;role&gt; for every agent, explorer included ([980e36e](https://github.com/broneq/bdk/commit/980e36eb8c5ef37b56568256b5ae3b3190c7e42c))
* **bdk:** models.&lt;role&gt; for every agent, explorer included ([fd10cb5](https://github.com/broneq/bdk/commit/fd10cb54a7cc0cf92fc716da6c789366b76cb0ee)), closes [#274](https://github.com/broneq/bdk/issues/274)
* **bdk:** project rules in the settings; design and plan rules reach their roles ([7440017](https://github.com/broneq/bdk/commit/74400174fbf48741d5d4c5df14b2f7d8645e1d13))
* **bdk:** rename the review round record to review.md ([34198dc](https://github.com/broneq/bdk/commit/34198dc3ea7b0a0bc16b6a5d70d3757b6d19ff7a))
* **bdk:** review the commits since the previous review in /bdk:pr-review --verify ([0c22884](https://github.com/broneq/bdk/commit/0c22884da3d8676e94a54d9edd2312422bd0a3bf))
* **bdk:** review the commits since the previous review in /bdk:pr-review --verify ([0a36ecb](https://github.com/broneq/bdk/commit/0a36ecb750102f3428e0ac6af15f379ee53bec7f))
* **bdk:** reviewers read the project instructions the judge levels against ([81c48bd](https://github.com/broneq/bdk/commit/81c48bdfc253d6d72b9b447b4cefeed9216ab217))
* **bdk:** reviewers read the project instructions the judge levels against ([46d603b](https://github.com/broneq/bdk/commit/46d603bff62c2f1e5108acea4ff8de0657baed10))
* **bdk:** run checks at part, wave and review points ([cf0f9ea](https://github.com/broneq/bdk/commit/cf0f9ea07b62eff795aca3293e3bc56b626b00b3)), closes [#317](https://github.com/broneq/bdk/issues/317)
* **bdk:** ship the BDK OpenSpec schema ([d23d7bd](https://github.com/broneq/bdk/commit/d23d7bdc73ef85b4a1270da280cb80bb59e745e5))
* **bdk:** ship the BDK OpenSpec schema ([e23cc49](https://github.com/broneq/bdk/commit/e23cc498b9d532f8b0d0af6539a9674fd13b6459)), closes [#180](https://github.com/broneq/bdk/issues/180)
* **bdk:** verify mode and several pull requests for /bdk:pr-review ([b4cace5](https://github.com/broneq/bdk/commit/b4cace5e75006bb9f7f38d263d12e70a7c95d963))
* **bdk:** verify mode and several pull requests for /bdk:pr-review ([1c62361](https://github.com/broneq/bdk/commit/1c6236160f467001625c4fc4311496d20b32f520))
* **check:** plan the checks and let the agent run the real command ([74cc490](https://github.com/broneq/bdk/commit/74cc49070d7945b4e29f9cebcc24c0976e346240))
* **check:** rename bdk check plan to bdk check prepare; align stale ADRs and terms ([a8c7abe](https://github.com/broneq/bdk/commit/a8c7abe3d3b73ea00a8db438ca756eb51559fe8f))
* **cli:** check the Verified by line of each present scenario ([#431](https://github.com/broneq/bdk/issues/431)) ([0f6b633](https://github.com/broneq/bdk/commit/0f6b6334690490a4a79b395c8afb5987acdbc8b0)), closes [#427](https://github.com/broneq/bdk/issues/427)
* **config:** settings for doc paths and the issue tracker ([a3088e8](https://github.com/broneq/bdk/commit/a3088e8df4b023412cc70c9bf97ccda61b8596b1)), closes [#460](https://github.com/broneq/bdk/issues/460)
* **diagnostics:** diagnose a finished run with /bdk:diagnose-run ([4d2da5f](https://github.com/broneq/bdk/commit/4d2da5f4133dfef82cc4365dbd906395d7480f97))
* **diagnostics:** diagnose a finished run with /bdk:diagnose-run ([208617e](https://github.com/broneq/bdk/commit/208617e1d888f13df7c24a33def3638d7da89602))
* **docs:** user documentation site with a generated reference and docs upkeep ([b008557](https://github.com/broneq/bdk/commit/b008557ac67aefe3d74e11c1c7cd802591c524ab))
* **docs:** user documentation site with a generated reference and docs upkeep ([9170ee7](https://github.com/broneq/bdk/commit/9170ee7191f0988add6d243cf6db82c728f157d4)), closes [#268](https://github.com/broneq/bdk/issues/268)
* **evals:** add the B1-sized household-book fixture ([dd7e655](https://github.com/broneq/bdk/commit/dd7e655cf62c6719a492897a1ab5480ef44f70be))
* **evals:** add the B1-sized household-book fixture ([bb963cd](https://github.com/broneq/bdk/commit/bb963cdb45e7af0082c2b70bc5cdb6336050ea78))
* **evals:** add the eval suite setup of the bdk plugin ([0579ed5](https://github.com/broneq/bdk/commit/0579ed50c53561ae5900038f9c27315ded95d9f7))
* **evals:** add the eval suite setup of the bdk plugin ([fcad0f7](https://github.com/broneq/bdk/commit/fcad0f78905f188d1ccb8776c6506d35229c8163)), closes [#189](https://github.com/broneq/bdk/issues/189)
* **evals:** cover the /bdk:plan gap stop and passed-plan resume ([3f3ea0c](https://github.com/broneq/bdk/commit/3f3ea0c754fea7065daa2f926538d820cc4d7053))
* **evals:** cover the /bdk:plan gap stop and passed-plan resume ([11a953d](https://github.com/broneq/bdk/commit/11a953d612a4c80e54fe051d2e26b73916cc6642))
* **evals:** measure a B1-sized run with spec conformance in review ([fa85535](https://github.com/broneq/bdk/commit/fa85535b7a104668457072a0b5fd185067fda5f9))
* **evals:** measure a B1-sized run with spec conformance in review ([cf82dbd](https://github.com/broneq/bdk/commit/cf82dbdc59e1812630c36369666c1cfaae831f28))
* **evals:** measure plan-draft on the B1-sized fixture ([ec0d528](https://github.com/broneq/bdk/commit/ec0d5282a80a83d614ecf8412dea0c5ea1e81364))
* **evals:** measure plan-draft on the B1-sized fixture ([2f6dc3e](https://github.com/broneq/bdk/commit/2f6dc3ee39aabe46069fa1ca00675c993d762856))
* **evals:** measure plan-to-PR speed on the B1-sized fixture ([d97f2a2](https://github.com/broneq/bdk/commit/d97f2a288f8452d8154c95348125ca5160374d92))
* **evals:** measure plan-to-PR speed on the B1-sized fixture ([fc46f99](https://github.com/broneq/bdk/commit/fc46f99615a7f89820b6a0643ca039d062b5e49c))
* **evals:** measure the design-gap stop of plan-draft ([cb927f5](https://github.com/broneq/bdk/commit/cb927f58fabbce1051e1b699c97533a93d390b6d))
* **evals:** measure the design-gap stop of plan-draft ([fc22138](https://github.com/broneq/bdk/commit/fc22138039f35298a611ebf778d70346047d1f8c))
* **execute:** build every part in the main checkout, one at a time ([fcb7001](https://github.com/broneq/bdk/commit/fcb7001113f87e04910b8d965684a3757299d2ac)), closes [#406](https://github.com/broneq/bdk/issues/406)
* **plan:** bdk plan check --issue checks acceptance scenario coverage ([a9aacc9](https://github.com/broneq/bdk/commit/a9aacc997b2de2a4c9d4405dc0b3e642eb8e2615))
* **plugins:** add the bdk plugin skeleton and its CLI frame ([fea15d7](https://github.com/broneq/bdk/commit/fea15d794637dffc9a364e86bb62f44ca249bd12))
* **run:** gate files and verifier reports carry their decision in a YAML frontmatter ([5fd1a4e](https://github.com/broneq/bdk/commit/5fd1a4ec625fead29984a953981b819af8b6ad8f))
* **skills:** /bdk:setup writes paths for check items in a multi-package repository ([5f9d096](https://github.com/broneq/bdk/commit/5f9d0960b6abbd6bde9c4382bcad8b3a255ff18b))
* **skills:** /bdk:setup writes paths for check items in a multi-package repository ([d79cfcf](https://github.com/broneq/bdk/commit/d79cfcfde82d6c90bcee59b8b5805eb0fbcd0948)), closes [#284](https://github.com/broneq/bdk/issues/284)
* **skills:** add /bdk:cli, the skill that teaches the main session the bdk CLI ([b6e0674](https://github.com/broneq/bdk/commit/b6e06744fed9fb3b8f695fb1b2c7e407771a7563))
* **skills:** add /bdk:cli, the skill that teaches the main session the bdk CLI ([188df26](https://github.com/broneq/bdk/commit/188df26cd6c21458abff19b149cedb7582c8cc27))
* **skills:** build a part alone in its wave in the main checkout ([2dd559f](https://github.com/broneq/bdk/commit/2dd559f022e479f3fb8e5247600a934dbdf5299e))
* **skills:** build a part alone in its wave in the main checkout ([4339327](https://github.com/broneq/bdk/commit/4339327fc7c76d80911e452d0bcd566d049b27db)), closes [#306](https://github.com/broneq/bdk/issues/306)
* **skills:** check spec conformance in every review round ([b6fb1f5](https://github.com/broneq/bdk/commit/b6fb1f53e5f5b611e9bcc724f35037abb3cc4823))
* **skills:** check spec conformance in every review round ([95d5ca1](https://github.com/broneq/bdk/commit/95d5ca1fb054325c243ba6539e339163480ef29e))
* **skills:** close clears an E2E path the review judged not-a-problem ([959d306](https://github.com/broneq/bdk/commit/959d3064a2661ea42dc4b2d6bd7ad74b829548e2))
* **skills:** close clears an E2E path the review judged not-a-problem ([eb7be00](https://github.com/broneq/bdk/commit/eb7be0097d36637e1c996c53d30bf3204249d298))
* **skills:** comment-audit block and BDK-CQ-4 per ADR-0028 ([b9f124f](https://github.com/broneq/bdk/commit/b9f124f4e1ece6a81ce3b45ec604241a51474540)), closes [#467](https://github.com/broneq/bdk/issues/467)
* **skills:** design-draft question cards a developer can decide from ([e15d351](https://github.com/broneq/bdk/commit/e15d35128a935aad96f4953bc690846747cf5cad))
* **skills:** glossary block for the project's domain glossary ([f19fa48](https://github.com/broneq/bdk/commit/f19fa481128e86ecdfca33a4d5a74fa62f819d21))
* **skills:** judge levels a holding E2E failure blocker ([3441f82](https://github.com/broneq/bdk/commit/3441f82861a861d4344bc931525b49d9643ea845))
* **skills:** judge levels a holding E2E failure blocker ([cf72dbc](https://github.com/broneq/bdk/commit/cf72dbc00cb9a22c0e953ce6832b79f6230d90b1)), closes [#391](https://github.com/broneq/bdk/issues/391)
* **skills:** list the review's deferred findings in the close PR body ([b17c443](https://github.com/broneq/bdk/commit/b17c443788d11532ffbbc631f2e9fffde056e757))
* **skills:** list the review's deferred findings in the close PR body ([5c3fa1c](https://github.com/broneq/bdk/commit/5c3fa1c508bafa4b192085ecb8bb096b4eaea525))
* **skills:** map the project before setup writes checks and report every left-out tool ([63d7944](https://github.com/broneq/bdk/commit/63d79444e5778a39b39fa882ba0ef5ffac0736b9))
* **skills:** name the review stage's decisions in the close PR body ([7df5e9b](https://github.com/broneq/bdk/commit/7df5e9b25ab19757bfb84b05b4d5dbb249e49b33))
* **skills:** name the review stage's decisions in the close PR body ([322b249](https://github.com/broneq/bdk/commit/322b249e7fd7a6f1ab441efcba552709582bea43))
* **skills:** one spec trace per review round, none at close when nothing changed ([60720a8](https://github.com/broneq/bdk/commit/60720a88d747edc2b56c24790719a29e9e2d26e7))
* **skills:** plan a scenario for a requirement a spec-text fix adds and validate changed deltas ([faea3ae](https://github.com/broneq/bdk/commit/faea3ae9127113bdc1d76840946680f8d982779f))
* **skills:** plan a scenario for a requirement a spec-text fix adds and validate changed deltas ([207c968](https://github.com/broneq/bdk/commit/207c96858212718fc636f62e4da3075dd349b2be)), closes [#373](https://github.com/broneq/bdk/issues/373)
* **skills:** plan-draft marks present scenarios, verify-plan checks the markers ([8c60844](https://github.com/broneq/bdk/commit/8c608448a1a7314e22700b3105d78ffea417b82e))
* **skills:** plan-draft marks present scenarios, verify-plan checks the markers ([3e43770](https://github.com/broneq/bdk/commit/3e43770411a440e270728e584bc71ba04bbc9145)), closes [#382](https://github.com/broneq/bdk/issues/382)
* **skills:** plan-draft puts shared functions in wave 1 and keeps room in each part ([#432](https://github.com/broneq/bdk/issues/432)) ([9dbf0ec](https://github.com/broneq/bdk/commit/9dbf0ec22e2e6aa9ec052eb97442d4db2115be3a))
* **skills:** report the decision surface in /bdk:setup ([2a0b378](https://github.com/broneq/bdk/commit/2a0b37802e60290b8bd2b1535ee8726b2dc5858f))
* **skills:** report the decision surface in /bdk:setup ([000ec58](https://github.com/broneq/bdk/commit/000ec5888c85496d3eb1082dc49e7f0adad73146)), closes [#245](https://github.com/broneq/bdk/issues/245)
* **skills:** run bdk:explorer on sonnet and map how the project runs its tests ([13d246c](https://github.com/broneq/bdk/commit/13d246c2435ec742d5ca920f09273a597deed32e))
* **skills:** run bdk:explorer on sonnet and map how the project runs its tests ([0158601](https://github.com/broneq/bdk/commit/01586017d4d454eae7708c7341b9eddc25d18e67)), closes [#410](https://github.com/broneq/bdk/issues/410)
* **skills:** shared agent protocols in preloaded reference skills ([14a4500](https://github.com/broneq/bdk/commit/14a450017bd372b6c9e03b93b1d4b02c2fb4d09c))
* **skills:** skip the E2E re-run of a review round whose fixes changed only tests ([970191f](https://github.com/broneq/bdk/commit/970191fe966eccd56e42e50a2124bb7f06d8109e))
* **skills:** skip the E2E re-run of a review round whose fixes changed only tests ([0da3be8](https://github.com/broneq/bdk/commit/0da3be8b2eb409d9878d9dbf096e7542b9b5d2aa)), closes [#264](https://github.com/broneq/bdk/issues/264)
* **skills:** stages propose and close check ADR, glossary and C4 changes ([180b914](https://github.com/broneq/bdk/commit/180b9147d91c57d4cefa65144dd04311891522d7)), closes [#466](https://github.com/broneq/bdk/issues/466)
* **skills:** stages run on tracker specs, OpenSpec removed from bdk ([b525bed](https://github.com/broneq/bdk/commit/b525bedcc67b66a713de07448a4b97f16d835e20)), closes [#465](https://github.com/broneq/bdk/issues/465)
* **skills:** start the integration reviewer with the E2E tester ([65f1dea](https://github.com/broneq/bdk/commit/65f1deabd05cdfd8c1dc4637b273d1a7efb29b17))
* **skills:** start the integration reviewer with the E2E tester ([7b5ea31](https://github.com/broneq/bdk/commit/7b5ea312801d1af89614ad0f3c01d0fa02427d7f)), closes [#263](https://github.com/broneq/bdk/issues/263)
* **skills:** start the review round's spec check with the integration reviewer ([20426b4](https://github.com/broneq/bdk/commit/20426b4aab60fb48489e081358fa023981afa8fe))
* **skills:** start the review round's spec check with the integration reviewer ([83a7de7](https://github.com/broneq/bdk/commit/83a7de772eb25090470405a8f3d7e1c500dfbc2c))
* **skills:** verify-design fails an AC narrowed under one option ([#429](https://github.com/broneq/bdk/issues/429)) ([838fc07](https://github.com/broneq/bdk/commit/838fc079ac8a7d7cd4bc4b8c113354e4e06d194d)), closes [#426](https://github.com/broneq/bdk/issues/426)
* **tracker:** read and write the change's issue with batched calls ([0250f2c](https://github.com/broneq/bdk/commit/0250f2ceab224aa9755e3aeb9dcc728728a721ab)), closes [#464](https://github.com/broneq/bdk/issues/464)


### Bug Fixes

* **bdk:** eval runs find a readable openspec ([aeda28a](https://github.com/broneq/bdk/commit/aeda28a51559350675ed79987c5a7c0f8c30c4f3))
* **bdk:** eval runs find a readable openspec ([3f11558](https://github.com/broneq/bdk/commit/3f11558daa0fc5bc6f3ff165d4e9d659a7723db5)), closes [#300](https://github.com/broneq/bdk/issues/300)
* **bdk:** eval runs read the git shell prefix ([12fc695](https://github.com/broneq/bdk/commit/12fc695723977ec3c6494dcb8a53b401f64d8574))
* **bdk:** eval runs read the git shell prefix ([ac0417c](https://github.com/broneq/bdk/commit/ac0417c743c4854b94a1b16aeab0d78460bbde56)), closes [#313](https://github.com/broneq/bdk/issues/313)
* **evals:** delete each eval scaffold when its test finishes ([00abf2e](https://github.com/broneq/bdk/commit/00abf2e4add0e7ce672fe17fd8cec779e2021459))
* **evals:** delete each eval scaffold when its test finishes ([c1d1b03](https://github.com/broneq/bdk/commit/c1d1b03130324eda6c47923505f124b8a49c3c7c)), closes [#336](https://github.com/broneq/bdk/issues/336)
* **evals:** keep npm's update check out of eval runs and run Lavish commands alone ([f3b4cc7](https://github.com/broneq/bdk/commit/f3b4cc7e69f01fb682f1e4ba0c5ec51f5048b9b3))
* **evals:** keep npm's update check out of eval runs and run Lavish commands alone ([cbf8e29](https://github.com/broneq/bdk/commit/cbf8e29a974f5e8cbe50c1d5f17245a1cf3f6367))
* **skills:** build a fix part that only adds a test of present behaviour ([e19a25a](https://github.com/broneq/bdk/commit/e19a25ad2f7d7368ce48577919d75cf3a2449dec))
* **skills:** build a fix part that only adds a test of present behaviour ([4e23ab8](https://github.com/broneq/bdk/commit/4e23ab83044f325d6893f90cc75ed55b73ad05eb))
* **skills:** cover debug too-large and resume, fix the red-seen miss ([c42389f](https://github.com/broneq/bdk/commit/c42389fe033306de80d72c63d0fcbb97a02c0a01))
* **skills:** cover debug too-large and resume, fix the red-seen miss ([1a73624](https://github.com/broneq/bdk/commit/1a736248b6d6ff903acf2219ccb570017aef9eed)), closes [#262](https://github.com/broneq/bdk/issues/262)
* **skills:** dogfood fixes for setup, propose and the design stage ([5e7afce](https://github.com/broneq/bdk/commit/5e7afce2fac4bb60d5d6d2c21e643eccd9681a12))
* **skills:** dogfood fixes for setup, propose and the design stage ([27ea99f](https://github.com/broneq/bdk/commit/27ea99fe3c90ab32369ea76285844af737a2b416))
* **skills:** fail a spec delta OpenSpec refuses in every spec check ([c3f55e0](https://github.com/broneq/bdk/commit/c3f55e0a261e504a8de59a5d14751093e043ff56))
* **skills:** fail a spec delta OpenSpec refuses in every spec check ([37ab6b1](https://github.com/broneq/bdk/commit/37ab6b108144f7f133a15d9f5b265fa8e36f9731)), closes [#374](https://github.com/broneq/bdk/issues/374)
* **skills:** keep substitution characters out of quoted bdk arguments in the review blocks ([d1a718f](https://github.com/broneq/bdk/commit/d1a718f896e538a095dca83977c50b183172dc00))
* **skills:** keep substitution characters out of quoted bdk arguments in the review blocks ([aefb681](https://github.com/broneq/bdk/commit/aefb681541cd1ed4f886c8fefa98f5018a4feaff)), closes [#395](https://github.com/broneq/bdk/issues/395)
* **skills:** level a Change scenario without a test should-fix ([6f2904a](https://github.com/broneq/bdk/commit/6f2904aa86c47dc151bdf9f01e7e8365887d7bfa))
* **skills:** level a Change scenario without a test should-fix ([a9d046c](https://github.com/broneq/bdk/commit/a9d046c3f5ea4b5dbab132efb53362d549ac63de)), closes [#371](https://github.com/broneq/bdk/issues/371)
* **skills:** log a defect seen outside a fix round's scope as a finding ([687a976](https://github.com/broneq/bdk/commit/687a97688689b84109ebdc419fd1ded1c077b229))
* **skills:** log a defect seen outside a fix round's scope as a finding ([6c7b383](https://github.com/broneq/bdk/commit/6c7b38301ff936f370450418bcf591bcaa22c9c7)), closes [#367](https://github.com/broneq/bdk/issues/367)
* **skills:** name a related defect in diagnose-bug instead of fixing it ([f3c1f50](https://github.com/broneq/bdk/commit/f3c1f50d080ca28e7f1fb3b8f075579f5aac91f6))
* **skills:** name a related defect in diagnose-bug instead of fixing it ([cdf1613](https://github.com/broneq/bdk/commit/cdf1613210cc0142dfce81f360be4b16af0f7d0a)), closes [#359](https://github.com/broneq/bdk/issues/359)
* **skills:** pass skill-check on every plugin and run it in CI ([562931f](https://github.com/broneq/bdk/commit/562931ff2b4eb454c9574c85df148d24444d7944))
* **skills:** plan check call matches the Bash grant ([f2bf418](https://github.com/broneq/bdk/commit/f2bf418423aae63a31f7e50a383b6baee7a9b06d))
* **skills:** plan check call matches the Bash grant ([03decd0](https://github.com/broneq/bdk/commit/03decd04cbc16798107ecf76fd64db0cd21c7eca))
* **skills:** route one plan part to implement-part, not /bdk:execute ([b27b7fb](https://github.com/broneq/bdk/commit/b27b7fb2d5c84f3cd00843a6bcf5f57149643a7a))
* **skills:** route one plan part to implement-part, not /bdk:execute ([4e33a4a](https://github.com/broneq/bdk/commit/4e33a4a594066592dc45ae55dc4fd9468c5f380b)), closes [#343](https://github.com/broneq/bdk/issues/343)
* **skills:** run each bdk call of plan and the verifier on its own ([119087b](https://github.com/broneq/bdk/commit/119087b5b59ce7c73bbcca2885933e8be0430a9b))
* **skills:** run each bdk call of plan and the verifier on its own ([646ab39](https://github.com/broneq/bdk/commit/646ab396830dfe4656a5bd673fa45f6d3cfb96a4)), closes [#342](https://github.com/broneq/bdk/issues/342)
* **skills:** run every bdk call of the review blocks as the whole Bash command ([00c7e72](https://github.com/broneq/bdk/commit/00c7e721f80b54fecef94cdbd3e81e984cf7c6b8))
* **skills:** run every bdk call of the review blocks as the whole Bash command ([cd7768c](https://github.com/broneq/bdk/commit/cd7768c1e43bc909b1d002f260b7cc599ff1ca33)), closes [#376](https://github.com/broneq/bdk/issues/376)
* **skills:** start every agent with an explicit run_in_background ([c728841](https://github.com/broneq/bdk/commit/c728841930e494ab0aca13304508070c303144f0))
* **skills:** start every agent with an explicit run_in_background ([3b870bd](https://github.com/broneq/bdk/commit/3b870bdd5f95fa313876a0a1c1fca4e7ec5edfcf))
