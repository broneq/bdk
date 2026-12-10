// `bdk run inputs`: the input a verifier report or a publication record of a Change records, as the run
// directory holds it now (ADR-0031).

import type { InputKind } from "../domain/inputs.ts";
import type { InputsResult } from "../schema/inputs.ts";
import { currentInput } from "../store/inputs.ts";
import { existingChange } from "../store/status.ts";
import type { RunDeps } from "./status.ts";

export function inputs(deps: RunDeps, change: string, kind: InputKind): InputsResult {
  const name = existingChange(deps.files, deps.cwd, change);
  return { change: name, for: kind, input: currentInput(deps.files, deps.cwd, name, kind) };
}
