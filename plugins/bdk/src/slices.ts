// The slice matrix of the bdk CLI (ADR-0009).
// Plain data, no imports: `eslint.architecture.ts` reads it to generate the architecture lint,
// so a new slice or a new edge is one entry here, with the reason in `why`.

export type Admission = "os-boundary" | "frame" | "three-slices";

/** Every slice under `src/`, and the slices whose `index.ts` its use cases may import. */
export const SLICES: Readonly<
  Record<string, { readonly imports: readonly string[]; readonly why: string }>
> = {
  adr: {
    imports: ["config"],
    why: "bdk adr reads docs.adr.* through loadConfig; the module map comes injected from main.ts",
  },
  arch: {
    imports: ["config"],
    why: "bdk arch render and bdk arch check read the path of the architecture doc, docs.architecture, through loadConfig",
  },
  check: {
    imports: ["config", "findings"],
    why: "bdk check prepare reads tools.* through loadConfig and bdk check record appends red checks through addFinding",
  },
  config: { imports: [], why: "leaf: the configuration every other slice may read" },
  diagnostics: {
    imports: [],
    why: "leaf: counts a run from the host's transcripts; reads no other slice's files",
  },
  findings: { imports: [], why: "leaf: the findings event log of a review round" },
  git: {
    imports: [],
    why: "review scope, reviewer groups and new comments of a branch; reads only git and its own files",
  },
  hooks: {
    imports: ["config"],
    why: "the session-start context and the subagent-git guard read the resolved configuration through loadConfig",
  },
  plan: {
    imports: ["config"],
    why: "bdk plan check reads the part limits plan.part.* through loadConfig, a config use case",
  },
  rules: {
    imports: ["config"],
    why: "bdk rules for reads languages and the rules entries with their layers through loadConfig, a config use case",
  },
  report: {
    imports: ["findings", "plan"],
    why: "bdk report html reads the parts, their waves and the issue's scenarios through readPlan, a plan use case (#551), and folds each review round through listFindings, a findings use case (#562)",
  },
  tracker: {
    imports: ["config", "plan", "run"],
    why: "bdk tracker reads tracker.kind and tracker.address through loadConfig, a config use case; publishing and rebuilding a stage write its publication record through recordPublished, with the input hashes of inputOf and hashOf, run use cases (ADR-0041); the BDK plan comment draws the waves of shapePlan, a plan use case (#551)",
  },
  run: {
    imports: ["findings"],
    why: "bdk run status folds the last review round through listFindings, a findings use case",
  },
};

/** Every module under `src/shared/`, and why it is shared rather than owned by a slice. */
export const SHARED: Readonly<
  Record<string, { readonly admitted: Admission; readonly why: string }>
> = {
  cli: {
    admitted: "frame",
    why: "routing, help, flags, output, errors and exit codes of every command",
  },
  frontmatter: {
    admitted: "three-slices",
    why: "the --- YAML frontmatter of ADRs (adr), plan parts (plan), rule files (rules), publication records and verifier reports (run)",
  },
  fs: { admitted: "os-boundary", why: "file system" },
  gh: {
    admitted: "os-boundary",
    why: "child processes: the GitHub CLI, which holds the credential",
  },
  git: { admitted: "os-boundary", why: "child processes: the git executable" },
  glob: {
    admitted: "three-slices",
    why: "path globs of ADR governs (adr), sources (arch), tools paths (check) and rule paths (rules)",
  },
  shell: {
    admitted: "os-boundary",
    why: "child processes: the lines of a check plan through /bin/sh, for bdk check run",
  },
  stdin: { admitted: "os-boundary", why: "standard input, read for an explicit - argument" },
};
