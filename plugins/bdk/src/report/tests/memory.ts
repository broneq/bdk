// An in-memory `Files` for the report slice tests: absolute paths to file contents, and the
// pages written.

import type { Entry, Files } from "../../shared/fs/index.ts";

export const ROOT = "/work/app";

export function memory(tree: Record<string, string>): Files & {
  readonly written: Map<string, string>;
} {
  const written = new Map<string, string>();
  return {
    written,
    readText: (path) => written.get(path) ?? tree[path],
    list(dir) {
      const entries = new Map<string, boolean>();
      for (const path of [...Object.keys(tree), ...written.keys()]) {
        if (!path.startsWith(`${dir}/`)) continue;
        const [name = "", ...rest] = path.slice(dir.length + 1).split("/");
        entries.set(name, rest.length > 0 || entries.get(name) === true);
      }
      if (entries.size === 0) return undefined;
      return [...entries]
        .map(([name, isDir]): Entry => ({ name, dir: isDir }))
        .sort((a, b) => (a.name < b.name ? -1 : 1));
    },
    writeText: (path, text) => {
      written.set(path, text);
    },
    appendText: (path) => {
      throw new Error(`appended to ${path}`);
    },
    remove: (path) => {
      throw new Error(`removed ${path}`);
    },
  };
}

/** A plan part file. */
export function part(
  id: string,
  options: {
    readonly dependsOn?: readonly string[];
    readonly files: readonly string[];
    readonly title?: string;
    readonly owns?: readonly string[];
    readonly pattern?: string;
    readonly tasks?: readonly string[];
  },
): string {
  const tasks = options.tasks ?? ["1. Build it\n   - Verified by: test/a.test.js"];
  return [
    "---",
    `id: "${id}"`,
    `depends-on: [${(options.dependsOn ?? []).map((dep) => `"${dep}"`).join(", ")}]`,
    "files:",
    ...options.files.map((file) => `  - ${file}`),
    "---",
    "",
    `# Part ${id}: ${options.title ?? `Part ${id}`}`,
    "",
    "## Acceptance scenarios",
    "",
    ...(options.owns ?? []).map((name) => `- ${name}`),
    "",
    "## Pattern",
    "",
    `- ${options.pattern ?? "New: nothing like it exists"}`,
    "",
    "## Tasks",
    "",
    ...tasks,
    "",
  ].join("\n");
}
