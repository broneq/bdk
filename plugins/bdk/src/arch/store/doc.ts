// The architecture doc `docs.architecture` names (ADR-0028): read whole, and written whole by
// `bdk arch render`.

import { join } from "node:path";

import type { Files } from "../../shared/fs/index.ts";

/** The doc's text; undefined when it does not exist. */
export function readDoc(files: Files, root: string, path: string): string | undefined {
  return files.readText(join(root, path));
}

export function writeDoc(files: Files, root: string, path: string, text: string): void {
  files.writeText(join(root, path), text);
}
