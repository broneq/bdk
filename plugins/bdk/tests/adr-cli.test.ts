import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { adrGroup } from "../src/adr/index.ts";
import { checkSchema } from "../src/adr/schema/check.ts";
import { run } from "../src/shared/cli/index.ts";
import { files } from "../src/shared/fs/index.ts";

// `bdk adr` end to end (ADR-0028): the frame, the slice and the file system boundary against a
// temporary project, the way `src/main.ts` wires them.

let project: string;

beforeEach(() => {
  project = mkdtempSync(join(tmpdir(), "bdk-adr-"));
  mkdirSync(join(project, ".bdk"));
  mkdirSync(join(project, "openspec"));
  writeFileSync(join(project, ".bdk", "settings.yaml"), "");
});

afterEach(() => {
  rmSync(project, { recursive: true, force: true });
});

function write(path: string, text: string): void {
  mkdirSync(join(project, path, ".."), { recursive: true });
  writeFileSync(join(project, path), text);
}

const read = (path: string): string => readFileSync(join(project, path), "utf8");

async function bdk(
  args: readonly string[],
): Promise<{ code: number; stdout: string; stderr: string }> {
  let stdout = "";
  let stderr = "";
  const code = await run({
    argv: args,
    version: "0.0.0",
    nodeVersion: process.versions.node,
    groups: [adrGroup({ files, cwd: project, home: project, env: {} })],
    stdout: (text) => (stdout += text),
    stderr: (text) => (stderr += text),
  });
  return { code, stdout, stderr };
}

describe("bdk adr", () => {
  it("fails the check until the index is written, then derives the status and keeps the index current", async () => {
    write(
      "docs/adr/global/0001-cents.md",
      "---\nstatus: accepted\ndate: 2026-12-01\nissues: ['#12']\n---\n\n# Amounts are integer cents\n",
    );
    const stale = await bdk(["adr", "check", "--json"]);
    expect(stale.code).toBe(1);
    expect(checkSchema.parse(JSON.parse(stale.stdout)).problems).toMatchObject([
      { check: "index" },
    ]);

    expect(await bdk(["adr", "index"])).toMatchObject({ code: 0, stderr: "" });
    expect(read("docs/adr/README.md")).toContain(
      "| [ADR-0001](global/0001-cents.md) | Amounts are integer cents | accepted |",
    );
    expect((await bdk(["adr", "check"])).code).toBe(0);

    const status = await bdk(["adr", "status", "ADR-0001", "--pr", "#40", "--closed", "#12"]);
    expect(status).toMatchObject({ code: 0, stderr: "" });
    expect(status.stdout).toContain("ADR-0001: accepted -> implemented");
    expect(read("docs/adr/global/0001-cents.md")).toBe(
      "---\nstatus: implemented\ndate: 2026-12-01\nissues: ['#12']\nimplemented-by:\n  - \"#40\"\n---\n\n# Amounts are integer cents\n",
    );
    expect((await bdk(["adr", "check"])).code).toBe(0);
  });

  it("exits 2 when an issue of the record has no state", async () => {
    write(
      "docs/adr/global/0001-a.md",
      "---\nstatus: accepted\ndate: 2026-12-01\nissues: [12, 13]\n---\n# A\n",
    );
    const result = await bdk(["adr", "status", "1", "--closed", "12"]);
    expect(result.code).toBe(2);
    expect(result.stderr).toContain("no state for 13");
  });
});
