// The text form of `bdk tracker fetch`.

import type { FetchResult } from "../schema/fetch.ts";
import { renderIssue } from "./issue.ts";

export function renderFetch(result: FetchResult): string {
  const kept = result.source.written ? "written" : "kept as the Change started";
  const { design, plan, replaced } = result.rebuilt;
  const lines = [
    `source: ${result.source.path} (${kept})`,
    `BDK design comment: ${design}`,
    `BDK plan comment: ${plan}`,
    ...replaced.map((path) => `replaced, kept as: ${path}`),
  ];
  return `${renderIssue(result)}${lines.join("\n")}\n`;
}
