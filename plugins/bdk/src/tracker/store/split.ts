// The split file `bdk tracker split` reads: the sub-issues a published design creates
// (`docs/bdk/concepts/tracker-specs.md`).

import { dirname, resolve } from "node:path";
import { z } from "zod";

import { CliError } from "../../shared/cli/index.ts";
import type { Files } from "../../shared/fs/index.ts";
import { SUB_DESIGNS } from "../domain/split.ts";
import type { PlannedSub } from "../domain/split.ts";

const entry = z
  .strictObject({
    key: z.string().regex(/^[a-z0-9][a-z0-9-]*$/, "must match ^[a-z0-9][a-z0-9-]*$"),
    title: z.string().trim().min(1),
    body: z.string().optional(),
    "body-file": z.string().min(1).optional(),
    "blocked-by": z.array(z.string()).default([]),
    design: z.enum(SUB_DESIGNS).default("none"),
  })
  .refine((sub) => (sub.body === undefined) !== (sub["body-file"] === undefined), {
    message: "needs exactly one of body and body-file",
  });

const splitFile = z.strictObject({ "sub-issues": z.array(entry) });

function invalid(file: string, message: string): CliError {
  return new CliError(
    "usage/invalid-split",
    `${file}: ${message}`,
    'Fix the split file: {"sub-issues": [{"key", "title", "body" or "body-file", "blocked-by", "design"}]}.',
  );
}

/** The sub-issues of the split file; a `body-file` is relative to the split file. */
export function readSplit(files: Files, cwd: string, file: string): PlannedSub[] {
  const path = resolve(cwd, file);
  const text = files.readText(path);
  if (text === undefined) {
    throw new CliError(
      "usage/missing-file",
      `--file ${file}: no such file`,
      "Write the file first.",
    );
  }
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    throw invalid(
      file,
      `not valid JSON: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  const parsed = splitFile.safeParse(value);
  if (!parsed.success) {
    const [issue] = parsed.error.issues;
    const key = issue?.path.map(String).join(".") ?? "";
    throw invalid(file, `${key === "" ? "(root)" : key}: ${issue?.message ?? "invalid"}`);
  }
  return parsed.data["sub-issues"].map((sub) => {
    let body = sub.body;
    const bodyFile = sub["body-file"];
    if (bodyFile !== undefined) {
      body = files.readText(resolve(dirname(path), bodyFile));
      if (body === undefined)
        throw invalid(file, `${sub.key}: body-file ${bodyFile}: no such file`);
    }
    return {
      key: sub.key,
      title: sub.title.trim(),
      body: body ?? "",
      blockedBy: sub["blocked-by"],
      design: sub.design,
    };
  });
}
