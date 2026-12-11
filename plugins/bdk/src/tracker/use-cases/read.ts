// Reads one issue with the one query of `domain/github.ts`, and its artifacts with one REST call.

import { CliError } from "../../shared/cli/index.ts";
import { artifactListPath, parseArtifacts } from "../domain/artifact.ts";
import type { Artifact } from "../domain/artifact.ts";
import { ISSUE_QUERY, issueVariables, parseIssue } from "../domain/github.ts";
import type { Issue } from "../domain/github.ts";
import { formatRef } from "../domain/ref.ts";
import type { IssueRef } from "../domain/ref.ts";
import type { GitHub } from "./github.ts";

export function readIssue(
  github: GitHub,
  ref: IssueRef,
): { readonly issue: Issue; readonly repositoryId: string } {
  const read = parseIssue(github.graphql(ISSUE_QUERY, issueVariables(ref)));
  if (read === undefined) {
    throw new CliError(
      "env/no-issue",
      `${formatRef(ref)} does not exist or is not an issue`,
      "Check the reference and tracker.address.",
    );
  }
  return read;
}

/** The artifacts of the issue, every one with its current body, in one call (ADR-0045). */
export function readArtifacts(github: GitHub, ref: IssueRef): Artifact[] {
  return parseArtifacts(github.rest("GET", artifactListPath(ref)));
}
