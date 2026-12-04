// Reads one issue with the one query of `domain/github.ts`.

import { CliError } from "../../shared/cli/index.ts";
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
