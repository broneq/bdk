import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

import { runGroup } from "../src/run/index.ts";
import { git as sharedGit } from "../src/shared/git/index.ts";
import { run } from "../src/shared/cli/index.ts";
import { files } from "../src/shared/fs/index.ts";

// The frontmatter a skill, an agent or the docs tell an agent to write into a gate file or a
// verifier report is the frontmatter `bdk run status` reads (#483): each template is put into a
// finished run and must read without an error, so a template the CLI cannot read fails here.

const PLUGIN = join(import.meta.dirname, "..");
const REPO = join(PLUGIN, "..", "..");
const RUN = ".bdk/runs/c";

/** Each file that holds a template, and the run file its templates of each kind stand for. */
const SOURCES: Record<string, { readonly report?: string; readonly gate?: string }> = {
  "plugins/bdk/agents/verifier.md": { report: "design/verify-1.md" },
  "plugins/bdk/skills/verify-design/SKILL.md": { report: "design/verify-1.md" },
  "plugins/bdk/skills/spec-conformance/SKILL.md": { report: "close/spec-conformance.md" },
  "plugins/bdk/skills/design/SKILL.md": { gate: "design/gate.md" },
  "plugins/bdk/skills/debug/SKILL.md": { gate: "debug/gate.md" },
  "docs/bdk/concepts/run-state.md": { report: "plan/verify-1.md", gate: "design/gate.md" },
};

/** The fenced Markdown blocks of `text` that start with a frontmatter whose first key is `key`. */
function templates(text: string, key: string): string[] {
  return [...text.matchAll(/^```markdown\n([\s\S]*?)^```$/gm)]
    .map((match) => match[1] ?? "")
    .filter((block) => block.startsWith(`---\n${key}:`))
    .map((block) => block.replaceAll(/<[^>\n]*>/g, "x"));
}

/** A Change through every stage, its PR opened. */
function finished(): Record<string, string> {
  const report = "---\nverdict: pass\n---\n";
  return {
    ".bdk/runs/run.json": JSON.stringify({
      version: 1,
      mode: "interactive",
      queue: [{ change: "c" }],
      current: "c",
    }),
    [`${RUN}/issue.md`]: "## Proposal\n\n## Acceptance scenarios\n\n## Key decisions\n",
    [`${RUN}/design/verify-1.md`]: report,
    [`${RUN}/design/gate.md`]: "---\ngate: approved\nby: user\n---\n",
    [`${RUN}/plan/parts/01.md`]: "part",
    [`${RUN}/plan/verify-1.md`]: report,
    [`${RUN}/state.json`]: JSON.stringify({
      version: 1,
      parts: { "01": { status: "done", attempts: 1 } },
    }),
    [`${RUN}/review/round-1/review.md`]: "report",
    [`${RUN}/close/spec-conformance.md`]: report,
    [`${RUN}/close/pr.md`]: "https://github.com/o/r/pull/1",
  };
}

const roots: string[] = [];

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

async function status(tree: Record<string, string>): Promise<{ code: number; stderr: string }> {
  const root = mkdtempSync(join(tmpdir(), "bdk-run-templates-"));
  roots.push(root);
  for (const [path, text] of Object.entries(tree)) {
    mkdirSync(join(root, dirname(path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  let stderr = "";
  const code = await run({
    argv: ["run", "status", "--json"],
    version: "0.0.0",
    nodeVersion: "24.0.0",
    groups: [runGroup({ files, cwd: root, git: (cwd, args) => sharedGit(cwd, args) })],
    stdout: () => undefined,
    stderr: (text) => (stderr += text),
  });
  return { code, stderr };
}

describe("gate and verifier report templates", () => {
  const cases = Object.entries(SOURCES).flatMap(([source, at]) => {
    const text = readFileSync(join(REPO, source), "utf8");
    return [
      ...(at.report === undefined
        ? []
        : [{ source, kind: "report", file: at.report, key: "verdict" }]),
      ...(at.gate === undefined ? [] : [{ source, kind: "gate", file: at.gate, key: "gate" }]),
    ].map((each) => ({ ...each, blocks: templates(text, each.key) }));
  });

  it.each(cases)("$source holds a $kind template", ({ blocks }) => {
    expect(blocks.length).toBeGreaterThan(0);
  });

  it.each(cases)("$source: bdk run status reads its $kind template", async ({ file, blocks }) => {
    for (const block of blocks) {
      expect(await status({ ...finished(), [`${RUN}/${file}`]: block })).toEqual({
        code: 0,
        stderr: "",
      });
    }
  });
});
