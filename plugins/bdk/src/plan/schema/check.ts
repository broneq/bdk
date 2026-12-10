// The `--json` result of `bdk plan check` (`docs/bdk/concepts/stages.md`).

import { z } from "zod";

import { CHECKS } from "../domain/check.ts";

const count = z.number().int().nonnegative();
const id = z.string().regex(/^\d{2}$/);

export const checkResult = z.object({
  ok: z.boolean(),
  limits: z.object({
    maxTasks: z.number().int().positive(),
    maxFiles: z.number().int().positive(),
    maxBytes: z.number().int().positive(),
    maxContextTokens: z.number().int().positive(),
  }),
  /** The issue `--issue` named, its scenario names and AC ids; null without `--issue`. */
  issue: z
    .object({ path: z.string().min(1), scenarios: z.array(z.string()), acs: z.array(z.string()) })
    .nullable(),
  parts: z.array(
    z.object({
      id,
      dependsOn: z.array(z.string()),
      tasks: count,
      files: count,
      bytes: count,
      wave: z.number().int().positive().nullable(),
    }),
  ),
  waves: z.array(z.object({ wave: z.number().int().positive(), parts: z.array(id).min(1) })),
  /** The plan verifiers' shares within `plan.verify.max-context-tokens`, in wave order. */
  verifyGroups: z.array(
    z.object({ group: z.number().int().positive(), parts: z.array(id).min(1), tokens: count }),
  ),
  problems: z.array(
    z.object({ check: z.enum(CHECKS), parts: z.array(id), message: z.string().min(1) }),
  ),
});

export type CheckResult = z.infer<typeof checkResult>;
