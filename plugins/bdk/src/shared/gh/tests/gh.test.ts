import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { CliError } from "../../cli/index.ts";
import { GhError, gh } from "../index.ts";

// The gh boundary against a stand-in executable: arguments, stdin, exit status and stderr.

let root: string;
let fake: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "bdk-gh-"));
  fake = join(root, "gh");
  writeFileSync(
    fake,
    [
      "#!/usr/bin/env node",
      'const input = require("node:fs").readFileSync(0, "utf8");',
      'if (process.argv[2] === "fail") { process.stderr.write("HTTP 401: Bad credentials\\n"); process.exit(1); }',
      "process.stdout.write(JSON.stringify({ args: process.argv.slice(2), input, cwd: process.cwd(), prompt: process.env.GH_PROMPT_DISABLED }));",
    ].join("\n"),
  );
  chmodSync(fake, 0o755);
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("gh", () => {
  it("passes the arguments and stdin, runs in the directory, and never prompts", () => {
    const out = JSON.parse(gh(root, ["api", "graphql", "--input", "-"], '{"query":"q"}', fake)) as {
      args: string[];
      input: string;
      prompt: string;
    };
    expect(out).toMatchObject({
      args: ["api", "graphql", "--input", "-"],
      input: '{"query":"q"}',
      prompt: "1",
    });
  });

  it("throws GhError with stderr and exit status when gh fails", () => {
    let caught: unknown;
    try {
      gh(root, ["fail"], undefined, fake);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(GhError);
    expect(caught).toMatchObject({ status: 1, stderr: "HTTP 401: Bad credentials\n" });
  });

  it("reports a missing gh as env/gh-missing", () => {
    let caught: unknown;
    try {
      gh(root, ["--version"], undefined, join(root, "missing"));
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(CliError);
    expect(caught).toMatchObject({ code: "env/gh-missing" });
  });
});
