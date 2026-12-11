// GitHub issue artifacts (ADR-0045): versioned documents attached to an issue, which carry the BDK
// documents instead of comments when `tracker.publish` is `artifacts`. GitHub reaches them over
// REST only; the list answers every artifact with its current body in one call, while the read of
// one artifact also answers the body of every version, so BDK reads through the list alone.
// Pure: paths, payloads and parsing.

import { z } from "zod";

import type { Document } from "./publication.ts";
import type { IssueRef } from "./ref.ts";

export interface Artifact {
  /** The artifact's number on its issue, which an edit names. */
  readonly number: number;
  readonly name: string;
  readonly url: string;
  readonly body: string;
}

/** The name each BDK document carries on the issue; the marker on its first line finds it. */
const NAMES: Readonly<Record<Document, string>> = {
  design: "BDK design",
  plan: "BDK plan",
  review: "BDK review",
};

/** GitHub's artifact type of each document: the plan is a `plan`, the others `generic`. */
const TYPES: Readonly<Record<Document, "generic" | "plan">> = {
  design: "generic",
  plan: "plan",
  review: "generic",
};

/** The endpoint that creates an artifact on the issue. */
export function artifactsPath(ref: IssueRef): string {
  return `repos/${ref.owner}/${ref.name}/issues/${String(ref.number)}/artifacts`;
}

/** The list of an issue's artifacts, at most 100 a page: BDK adds three. */
export function artifactListPath(ref: IssueRef): string {
  return `${artifactsPath(ref)}?per_page=100`;
}

/** The endpoint that edits artifact `number` of the issue. */
export function artifactPath(ref: IssueRef, number: number): string {
  return `repos/${ref.owner}/${ref.name}/issues/${String(ref.number)}/artifacts/${String(number)}`;
}

/** The body of the POST that creates the artifact of `kind`. */
export function newArtifact(
  kind: Document,
  body: string,
): { readonly type: string; readonly name: string; readonly body: string } {
  return { type: TYPES[kind], name: NAMES[kind], body };
}

const artifactNode = z.object({
  number: z.number().int(),
  name: z.string(),
  html_url: z.string(),
  body: z.string().nullable(),
});

function artifact(node: z.infer<typeof artifactNode>): Artifact {
  return { number: node.number, name: node.name, url: node.html_url, body: node.body ?? "" };
}

/** The artifacts of a list answer, in number order. */
export function parseArtifacts(data: unknown): Artifact[] {
  return z
    .array(artifactNode)
    .parse(data)
    .map(artifact)
    .sort((a, b) => a.number - b.number);
}

/** The artifact a POST created or a PATCH edited. */
export function parseArtifact(data: unknown): Artifact {
  return artifact(artifactNode.parse(data));
}
