// The status of an accepted decision derived from the state of its issues (ADR-0028): none closed
// `accepted`, some `partially-implemented`, all `implemented`.

import type { Adr, Status } from "./record.ts";

/** The statuses `bdk adr status` derives; the others are set when the design is published, or by hand. */
export const DERIVED: readonly Status[] = ["accepted", "partially-implemented", "implemented"];

/**
 * An issue or pull request reference reduced to what identifies it in one repository, so `#12`,
 * `12`, `acme/ledger#12` and `https://github.com/acme/ledger/issues/12` are one issue; any other
 * reference, such as a Jira key, is compared as written.
 */
export function issueKey(ref: string): string {
  const trimmed = ref.trim();
  const number = /^(?:#|[\w.-]+\/[\w.-]+#|https?:\/\/\S+\/(?:issues|pull)\/)(\d+)\/?$/.exec(
    trimmed,
  )?.[1];
  return number ?? trimmed;
}

export type Derived =
  | { readonly ok: true; readonly status: Status }
  | {
      readonly ok: false;
      readonly missing: readonly string[];
      readonly unknown: readonly string[];
    };

/**
 * The status from the states of the record's `issues`: every issue needs a state, and no state may
 * name an issue the record does not list. Without issues the status stays as it is.
 */
export function deriveStatus(
  adr: Adr,
  closed: readonly string[],
  open: readonly string[],
): Derived {
  const listed = new Set(adr.issues.map(issueKey));
  const closedKeys = new Set(closed.map(issueKey));
  const openKeys = new Set(open.map(issueKey));
  const unknown = [...closedKeys, ...openKeys].filter((key) => !listed.has(key));
  const missing = adr.issues.filter(
    (issue) => !closedKeys.has(issueKey(issue)) && !openKeys.has(issueKey(issue)),
  );
  if (unknown.length > 0 || missing.length > 0) return { ok: false, missing, unknown };
  if (listed.size === 0) return { ok: true, status: adr.status };
  const done = [...listed].filter((key) => closedKeys.has(key)).length;
  const status: Status =
    done === 0 ? "accepted" : done === listed.size ? "implemented" : "partially-implemented";
  return { ok: true, status };
}

/** The pull requests with `pr` appended, once. */
export function withPr(
  implementedBy: readonly string[],
  pr: string | undefined,
): readonly string[] {
  if (pr === undefined || implementedBy.some((each) => issueKey(each) === issueKey(pr))) {
    return implementedBy;
  }
  return [...implementedBy, pr];
}
