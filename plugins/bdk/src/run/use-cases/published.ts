// The publication records of a Change for the `tracker` slice (ADR-0041): the input of a stage as
// the run directory holds it now, the hash of one input file, and the record written when the
// stage was published to the tracker or rebuilt from it.

import type { Files } from "../../shared/fs/index.ts";
import { hashFile } from "../domain/inputs.ts";
import type { Input, InputKind } from "../domain/inputs.ts";
import { currentInput } from "../store/inputs.ts";
import { PUBLISHED, writePublished } from "../store/published.ts";

export type { Input, InputKind } from "../domain/inputs.ts";

/** The input of `kind` the run directory of `change` holds now, each file hashed. */
export function inputOf(files: Files, cwd: string, change: string, kind: InputKind): Input {
  return currentInput(files, cwd, change, kind);
}

/** The hash an input records for the run file `path` holding `text`. */
export function hashOf(path: string, text: string): string {
  return hashFile(path, text);
}

/** Writes the publication record of a stage; returns its path relative to `cwd`. */
export function recordPublished(
  files: Files,
  cwd: string,
  change: string,
  kind: InputKind,
  record: { readonly comment: string; readonly scopeLog?: string; readonly input: Input },
): string {
  return writePublished(files, cwd, change, kind, record);
}

/** The run-directory-relative path of the publication record of `kind`. */
export function publishedPath(kind: InputKind): string {
  return PUBLISHED[kind];
}
