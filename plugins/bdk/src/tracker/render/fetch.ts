// The text form of `bdk tracker fetch`.

import type { FetchResult } from "../schema/fetch.ts";
import { renderIssue } from "./issue.ts";

export function renderFetch(result: FetchResult): string {
  const kept = result.source.written ? "written" : "kept as the Change started";
  return `${renderIssue(result)}source: ${result.source.path} (${kept})\n`;
}
