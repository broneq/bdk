// `bdk tracker states`: the state of several issues in one query, for a step that decides on
// them, such as the status of an ADR from its `issues` (ADR-0028).

import { CliError } from "../../shared/cli/index.ts";
import { parseStates, statesQuery } from "../domain/github.ts";
import { formatRef } from "../domain/ref.ts";
import type { StatesResult } from "../schema/states.ts";
import { connect, refOf } from "./github.ts";
import type { TrackerDeps } from "./github.ts";

export function states(deps: TrackerDeps, input: { issues: readonly string[] }): StatesResult {
  if (input.issues.length === 0) {
    throw new CliError(
      "usage/missing-argument",
      "name at least one issue with --issue",
      "Run bdk tracker states --help for its flags.",
    );
  }
  const github = connect(deps);
  const refs = input.issues.map((text) => refOf(text, github.repo));
  const { query, variables } = statesQuery(refs);
  const found = parseStates(github.graphql(query, variables), refs.length);
  const missing = refs.filter((_, i) => found[i] === undefined).map(formatRef);
  if (missing.length > 0) {
    throw new CliError(
      "env/no-issue",
      `${missing.join(", ")} ${missing.length === 1 ? "does" : "do"} not exist or ${missing.length === 1 ? "is" : "are"} not an issue`,
      "Check the references and tracker.address.",
    );
  }
  return {
    issues: refs.map((ref, i) => {
      const issue = found[i];
      if (issue === undefined) throw new Error("unreachable");
      return { ref: formatRef(ref), ...issue };
    }),
    calls: github.calls(),
  };
}
