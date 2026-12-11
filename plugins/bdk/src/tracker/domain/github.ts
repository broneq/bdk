// The GitHub GraphQL documents of `bdk tracker` and the issue they read
// (`docs/bdk/concepts/tracker-specs.md`). Every read is one query; every write is one mutation
// that batches its operations as aliased fields, each taking its whole input from one variable.

import { z } from "zod";

import type { Artifact } from "./artifact.ts";
import { formatRef, parseRepo } from "./ref.ts";
import type { IssueRef } from "./ref.ts";

export type IssueState = "open" | "closed";

/** An issue linked to the change's issue: its parent, a blocker or a sub-issue. */
export interface Linked {
  readonly id: string;
  readonly ref: string;
  readonly title: string;
  readonly state: IssueState;
  readonly url: string;
}

export interface SubIssue extends Linked {
  /** The references of the issues that block it. */
  readonly blockedBy: readonly string[];
}

export interface Parent extends Linked {
  /** The state of each of its sub-issues, by reference. */
  readonly subIssues: readonly { readonly ref: string; readonly state: IssueState }[];
}

export interface Comment {
  /** The comment's node id, which an edit names; null in a local copy written before it was kept. */
  readonly id: string | null;
  readonly author: string | null;
  readonly createdAt: string;
  readonly url: string;
  readonly body: string;
}

/** The issue as GitHub holds it now. */
export interface Issue extends Linked {
  readonly body: string;
  readonly parent: Parent | null;
  readonly subIssues: readonly SubIssue[];
  readonly blockedBy: readonly Linked[];
  readonly comments: readonly Comment[];
  /** Its artifacts, read only when `tracker.publish` is `artifacts` (ADR-0045); else empty. */
  readonly artifacts: readonly Artifact[];
}

const repository = z.object({ nameWithOwner: z.string() });
const state = z.enum(["OPEN", "CLOSED"]);
const linkedNode = z.object({
  id: z.string(),
  number: z.number().int(),
  title: z.string(),
  state,
  url: z.string(),
  repository,
});
const commentNode = z.object({
  id: z.string(),
  author: z.object({ login: z.string() }).nullable(),
  createdAt: z.string(),
  url: z.string(),
  body: z.string(),
});

function comment(node: z.infer<typeof commentNode>): Comment {
  return {
    id: node.id,
    author: node.author?.login ?? null,
    createdAt: node.createdAt,
    url: node.url,
    body: node.body,
  };
}

const issueNode = linkedNode.extend({
  body: z.string(),
  repository: repository.extend({ id: z.string() }),
  parent: linkedNode
    .extend({
      subIssues: z.object({
        nodes: z.array(z.object({ number: z.number().int(), state, repository })),
      }),
    })
    .nullable(),
  subIssues: z.object({
    nodes: z.array(
      linkedNode.extend({
        blockedBy: z.object({
          nodes: z.array(z.object({ number: z.number().int(), repository })),
        }),
      }),
    ),
  }),
  blockedBy: z.object({ nodes: z.array(linkedNode) }),
  comments: z.object({ nodes: z.array(commentNode) }),
});

const LINKED = "id number title state url repository { nameWithOwner }";
const COMMENT = "id author { login } createdAt url body";

const ISSUE_FIELDS = `id number title state url repository { id nameWithOwner } body
  parent { ${LINKED} subIssues(first: 100) { nodes { number state repository { nameWithOwner } } } }
  subIssues(first: 100) { nodes { ${LINKED} blockedBy(first: 50) { nodes { number repository { nameWithOwner } } } } }
  blockedBy(first: 50) { nodes { ${LINKED} } }
  comments(last: 100) { nodes { ${COMMENT} } }`;

/** The one query that reads an issue with its parent, sub-issues, blockers and comments. */
export const ISSUE_QUERY = `query BdkTrackerIssue($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) { issue(number: $number) { ${ISSUE_FIELDS} } }
}`;

export function issueVariables(ref: IssueRef): Record<string, unknown> {
  return { owner: ref.owner, name: ref.name, number: ref.number };
}

function lower(value: "OPEN" | "CLOSED"): IssueState {
  return value === "OPEN" ? "open" : "closed";
}

function refOf(node: { number: number; repository: { nameWithOwner: string } }): string {
  const repo = parseRepo(node.repository.nameWithOwner);
  if (repo === undefined) throw new Error(`not a repository: ${node.repository.nameWithOwner}`);
  return formatRef({ ...repo, number: node.number });
}

function linked(node: z.infer<typeof linkedNode>): Linked {
  return {
    id: node.id,
    ref: refOf(node),
    title: node.title,
    state: lower(node.state),
    url: node.url,
  };
}

/**
 * The issue of an `ISSUE_QUERY` answer and the id of its repository, which a sub-issue is created
 * in; undefined when the repository has no such issue.
 */
export function parseIssue(
  data: unknown,
): { readonly issue: Issue; readonly repositoryId: string } | undefined {
  const answer = z
    .object({ repository: z.object({ issue: issueNode.nullable() }).nullable() })
    .parse(data);
  const node = answer.repository?.issue ?? null;
  if (node === null) return undefined;
  const issue: Issue = {
    ...linked(node),
    body: node.body,
    parent:
      node.parent === null
        ? null
        : {
            ...linked(node.parent),
            subIssues: node.parent.subIssues.nodes.map((sub) => ({
              ref: refOf(sub),
              state: lower(sub.state),
            })),
          },
    subIssues: node.subIssues.nodes.map((sub) => ({
      ...linked(sub),
      blockedBy: sub.blockedBy.nodes.map(refOf),
    })),
    blockedBy: node.blockedBy.nodes.map(linked),
    comments: node.comments.nodes.map(comment),
    artifacts: [],
  };
  return { issue, repositoryId: node.repository.id };
}

/** One query for the state of several issues, an aliased field per issue. */
export function statesQuery(refs: readonly IssueRef[]): {
  readonly query: string;
  readonly variables: Record<string, unknown>;
} {
  const variables: Record<string, unknown> = {};
  const params: string[] = [];
  const fields = refs.map((ref, i) => {
    const k = String(i);
    variables[`o${k}`] = ref.owner;
    variables[`r${k}`] = ref.name;
    variables[`n${k}`] = ref.number;
    params.push(`$o${k}: String!, $r${k}: String!, $n${k}: Int!`);
    return `i${k}: repository(owner: $o${k}, name: $r${k}) { issue(number: $n${k}) { number title state url } }`;
  });
  return {
    query: `query BdkTrackerStates(${params.join(", ")}) {\n  ${fields.join("\n  ")}\n}`,
    variables,
  };
}

/** The issues of a `statesQuery` answer, in the order asked; undefined for a missing one. */
export function parseStates(
  data: unknown,
  count: number,
): readonly (Omit<Linked, "id" | "ref"> | undefined)[] {
  const answer = z
    .record(
      z.string(),
      z
        .object({
          issue: z.object({ title: z.string(), state, url: z.string() }).nullable(),
        })
        .nullable(),
    )
    .parse(data);
  return Array.from({ length: count }, (_, i) => {
    const issue = answer[`i${String(i)}`]?.issue ?? null;
    return issue === null
      ? undefined
      : { title: issue.title, state: lower(issue.state), url: issue.url };
  });
}

/** The mutations `bdk tracker` batches, with the input type and the fields each one reads back. */
export const OPERATIONS = {
  createIssue: { input: "CreateIssueInput", select: "issue { id number title state url }" },
  updateIssue: { input: "UpdateIssueInput", select: "issue { id }" },
  addComment: { input: "AddCommentInput", select: `commentEdge { node { ${COMMENT} } }` },
  updateIssueComment: { input: "UpdateIssueCommentInput", select: `issueComment { ${COMMENT} }` },
  closeIssue: { input: "CloseIssueInput", select: "issue { id state }" },
  reopenIssue: { input: "ReopenIssueInput", select: "issue { id state }" },
  addBlockedBy: { input: "AddBlockedByInput", select: "issue { id }" },
} as const;

export type Operation = keyof typeof OPERATIONS;

export interface Write {
  /** The alias of the field and the name of its input variable. */
  readonly alias: string;
  readonly operation: Operation;
  readonly input: Readonly<Record<string, unknown>>;
}

/** One mutation running `writes` in order: GitHub runs the fields of a mutation one after another. */
export function batch(writes: readonly Write[]): {
  readonly query: string;
  readonly variables: Record<string, unknown>;
} {
  const params = writes.map(({ alias, operation }) => `$${alias}: ${OPERATIONS[operation].input}!`);
  const fields = writes.map(
    ({ alias, operation }) =>
      `${alias}: ${operation}(input: $${alias}) { ${OPERATIONS[operation].select} }`,
  );
  return {
    query: `mutation BdkTrackerWrite(${params.join(", ")}) {\n  ${fields.join("\n  ")}\n}`,
    variables: Object.fromEntries(writes.map(({ alias, input }) => [alias, input])),
  };
}

/** The issue a `createIssue` field of a batch answer created. */
export function createdIssue(
  data: unknown,
  alias: string,
): Omit<Linked, "ref"> & {
  readonly number: number;
} {
  const field = z
    .object({
      issue: z.object({
        id: z.string(),
        number: z.number().int(),
        title: z.string(),
        state,
        url: z.string(),
      }),
    })
    .parse((data as Record<string, unknown>)[alias]);
  return { ...field.issue, state: lower(field.issue.state) };
}

/** The comment an `addComment` field of a batch answer added. */
export function addedComment(data: unknown, alias: string): Comment {
  return comment(
    z
      .object({ commentEdge: z.object({ node: commentNode }) })
      .parse((data as Record<string, unknown>)[alias]).commentEdge.node,
  );
}

/** The comment an `updateIssueComment` field of a batch answer edited. */
export function updatedComment(data: unknown, alias: string): Comment {
  return comment(
    z.object({ issueComment: commentNode }).parse((data as Record<string, unknown>)[alias])
      .issueComment,
  );
}
