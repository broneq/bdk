// The `--json` result of `bdk run inputs` (`docs/bdk/concepts/run-state.md`, "Input hashes").

import { z } from "zod";

import { INPUT_KINDS } from "../domain/inputs.ts";

export const inputsResult = z.object({
  change: z.string(),
  for: z.enum(INPUT_KINDS),
  input: z.record(z.string(), z.string()),
});

export type InputsResult = z.infer<typeof inputsResult>;
