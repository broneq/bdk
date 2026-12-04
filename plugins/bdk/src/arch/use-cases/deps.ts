// What the arch slice needs from the OS, injected by `src/main.ts`, and the architecture doc
// every arch command starts from: its path from `docs.architecture`, its text and its module map.

import { loadConfig } from "../../config/index.ts";
import type { ConfigDeps } from "../../config/index.ts";
import { CliError } from "../../shared/cli/index.ts";
import { readMap } from "../domain/map.ts";
import type { ReadMap } from "../domain/map.ts";
import { readDoc } from "../store/doc.ts";

/** What the arch slice needs from the OS: the configuration's and the file system. */
export type ArchDeps = ConfigDeps;

export type Doc =
  | { readonly status: "no-doc"; readonly root: string; readonly file: string }
  | ({ readonly root: string; readonly file: string; readonly text: string } & ReadMap);

/** The project root and the configured path of the architecture doc. */
function located(deps: ArchDeps): { readonly root: string; readonly file: string } {
  const config = loadConfig(deps);
  if (config.status === "not-configured") {
    throw new CliError(
      "env/not-configured",
      `BDK is not configured in ${config.root}: missing ${config.missing.join(" and ")}`,
      "Run /bdk:setup.",
    );
  }
  if (config.status === "invalid") {
    const [first] = config.problems;
    throw new CliError(
      "env/config-invalid",
      `the BDK configuration is invalid${first === undefined ? "" : `: ${first.key}: ${first.message} (${first.file})`}`,
      "Run bdk config check.",
    );
  }
  return { root: config.root, file: config.settings.docs.architecture };
}

/** The architecture doc with its module map, or why there is none. */
export function loadDoc(deps: ArchDeps): Doc {
  const { root, file } = located(deps);
  const text = readDoc(deps.files, root, file);
  if (text === undefined) return { status: "no-doc", root, file };
  return { root, file, text, ...readMap(text) };
}
