// The text of `bdk arch render` (ADR-0028): what happened to each region, or the faults of the map.

import type { RenderResult } from "../schema/render.ts";

export function renderRender(result: RenderResult): string {
  if (!result.ok) {
    const count = result.problems.length;
    const lines = [
      `arch render: ${result.file} not written, the module map has ${String(count)} problem${count === 1 ? "" : "s"}`,
      ...result.problems.map((problem) => `  map: ${problem}`),
    ];
    return `${lines.join("\n")}\n`;
  }
  const changed = result.regions.some((region) => region.change !== "unchanged");
  const lines = [`arch render: ${result.file} ${changed ? "written" : "unchanged"}`];
  for (const region of result.regions) lines.push(`  ${region.name}: ${region.change}`);
  return `${lines.join("\n")}\n`;
}
