// The `report` command group (#551, ADR-0044): renders the summary page of a stage of a Change
// from its run files, for /bdk:show-summary to open. It writes only that page.

import type { Group } from "../shared/cli/index.ts";
import { htmlCommand } from "./commands/html.ts";
import type { ReportDeps } from "./use-cases/html.ts";

export type { ReportDeps } from "./use-cases/html.ts";

export function reportGroup(deps: ReportDeps): Group {
  return {
    name: "report",
    summary: "Summary pages of a Change",
    commands: [htmlCommand(deps)],
  };
}
