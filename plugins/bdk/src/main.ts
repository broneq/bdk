// The composition root of the bdk CLI: the one place that reads `process`, wires
// the command groups into the frame with their OS boundaries and sets the exit code.

import { homedir } from "node:os";
import { fileURLToPath } from "node:url";

import { adrGroup } from "./adr/index.ts";
import { archGroup, moduleNames } from "./arch/index.ts";
import { checkGroup } from "./check/index.ts";
import { configGroup } from "./config/index.ts";
import { diagnosticsGroup } from "./diagnostics/index.ts";
import { findingsGroup } from "./findings/index.ts";
import { gitGroup } from "./git/index.ts";
import { hooksGroup } from "./hooks/index.ts";
import { planGroup } from "./plan/index.ts";
import { reportGroup } from "./report/index.ts";
import { rulesGroup } from "./rules/index.ts";
import { runGroup } from "./run/index.ts";
import { states, trackerGroup } from "./tracker/index.ts";
import { run } from "./shared/cli/index.ts";
import type { Group } from "./shared/cli/index.ts";
import { files } from "./shared/fs/index.ts";
import { gh } from "./shared/gh/index.ts";
import { git } from "./shared/git/index.ts";
import { shell } from "./shared/shell/index.ts";
import { readStdin } from "./shared/stdin/index.ts";

/** Replaced by `build.ts` with the `plugin.json` version. */
declare const __BDK_VERSION__: string;

/** What the slices need from the OS; each slice's group factory takes the fields it uses. */
const deps = { files, cwd: process.cwd(), home: homedir(), env: process.env };

const trackerDeps = {
  ...deps,
  gh: (cwd: string, args: readonly string[], input?: string) => gh(cwd, args, input),
  git: (cwd: string, args: readonly string[]) => git(cwd, args),
};

// The bundle is `<plugin root>/dist/bdk.mjs`, so the plugin root is its parent directory.
const pluginRoot = fileURLToPath(new URL("..", import.meta.url));

const GROUPS: readonly Group[] = [
  checkGroup({
    ...deps,
    pluginRoot,
    git: (cwd, args) => git(cwd, args),
    shell: (line, options) => shell(line, options),
    now: () => Date.now(),
  }),
  archGroup(deps),
  configGroup(deps),
  findingsGroup({ files }),
  runGroup(deps),
  diagnosticsGroup(deps),
  // The bundle is `dist/bdk.mjs`, so the rule pack is `rules/` next to `dist/`.
  rulesGroup({ ...deps, pack: fileURLToPath(new URL("../rules", import.meta.url)) }),
  gitGroup({ ...deps, git: (cwd, args) => git(cwd, args) }),
  planGroup(deps),
  reportGroup(deps),
  hooksGroup({ ...deps, stdin: readStdin }),
  trackerGroup(trackerDeps),
  adrGroup({
    ...deps,
    moduleNames: () => moduleNames(deps),
    issueStates: (refs) => states(trackerDeps, { issues: refs }).issues.map((each) => each.state),
  }),
];

process.exitCode = await run({
  argv: process.argv.slice(2),
  version: __BDK_VERSION__,
  nodeVersion: process.versions.node,
  groups: GROUPS,
  stdout: (text) => process.stdout.write(text),
  stderr: (text) => process.stderr.write(text),
});
