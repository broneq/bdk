// The text of `bdk run inputs`: the `input:` block to copy into a frontmatter as printed.

import type { InputsResult } from "../schema/inputs.ts";

export function renderInputs(result: InputsResult): string {
  const lines = Object.entries(result.input).map(([path, hash]) => `  ${path}: ${hash}`);
  return lines.length === 0 ? "input: {}\n" : `input:\n${lines.join("\n")}\n`;
}
