// The text form of `bdk tracker sync`.

import type { SyncResult } from "../schema/sync.ts";
import { renderIssue } from "./issue.ts";

export function renderSync(result: SyncResult): string {
  const { comment, state, parentClosed, published } = result.written;
  const done = [
    ...published.map(
      (each) =>
        `BDK ${each.kind} ${each.carrier} ${each.written ? "published" : "unchanged"}: ${each.url}${each.record === null ? "" : ` (record: ${each.record})`}`,
    ),
    ...(comment === null ? [] : [`comment added: ${comment}`]),
    ...(state ? [`state set to ${result.state}`] : []),
    ...(parentClosed && result.parent !== null ? [`parent ${result.parent.ref} closed`] : []),
  ];
  return `${done.length === 0 ? "nothing to write" : done.join("\n")}\n${renderIssue(result)}`;
}
