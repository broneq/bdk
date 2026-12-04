// Conventional Commits: release-please derives versions and changelogs from them.
export default {
  extends: ["@commitlint/config-conventional"],
  // Two commits squash-merged into staging/v3 with an issue prefix before the
  // header; history now, linted again by the pull request that merged
  // staging/v3 into main (#452).
  ignores: [
    (message) =>
      message.startsWith("[#423] feat(agents): run bdk:designer on opus") ||
      message.startsWith("[#422] feat(skills)!: keep acceptance criteria"),
  ],
};
