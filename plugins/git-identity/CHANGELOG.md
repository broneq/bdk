# Changelog

## [0.3.0](https://github.com/broneq/bdk/compare/git-identity--v0.2.0...git-identity--v0.3.0) (2026-12-04)


### ⚠ BREAKING CHANGES

* **git-identity:** /git-identity:use, /git-identity:status and /git-identity:profile-add are gone. Run /git-identity:git-identity <action> from the plugin, or /git-identity <action> as a plain skill. Profiles and bindings are unchanged.
* **plugins:** bdk-skill-kit no longer commits dist/. Pin a commit of the release branch of broneq/bdk with path plugins/bdk-skill-kit instead of a tag of broneq/bdk-skill-kit; existing tag pins keep working.

### Features

* **git-identity:** one skill /git-identity with actions instead of three skills ([bf03dc7](https://github.com/broneq/bdk/commit/bf03dc7276f986ca02ee15da2bf83548dfaa0a8a))
* **plugins:** bring git-identity and bdk-skill-kit into the repository ([d832cb7](https://github.com/broneq/bdk/commit/d832cb740e59934f6b037a7834a31dac974b521e))


### Bug Fixes

* **skills:** pass skill-check on every plugin and run it in CI ([562931f](https://github.com/broneq/bdk/commit/562931ff2b4eb454c9574c85df148d24444d7944))


### Reverts

* **git-identity:** keep the three skills use, status and profile-add ([8dde1f1](https://github.com/broneq/bdk/commit/8dde1f12f267416737c08dd9750355741af962cd))

## [0.2.0](https://github.com/broneq/git-identity/compare/v0.1.0...v0.2.0) (2026-09-17)


### Features

* per-project GitHub account and git identity binding ([3f62907](https://github.com/broneq/git-identity/commit/3f629071470904b53c287f500fe1694e803004c6))
