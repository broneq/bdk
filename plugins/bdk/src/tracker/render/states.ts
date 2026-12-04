// The text form of `bdk tracker states`.

import type { StatesResult } from "../schema/states.ts";

export function renderStates(result: StatesResult): string {
  return result.issues.map((issue) => `${issue.ref} ${issue.state} ${issue.title}\n`).join("");
}
