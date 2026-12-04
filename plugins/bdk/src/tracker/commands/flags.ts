// Flags several `bdk tracker` commands share.

import { CliError } from "../../shared/cli/index.ts";
import type { Flag, Input } from "../../shared/cli/index.ts";

export const RUN: Flag = {
  type: "string",
  description: "The run's directory name under .bdk/runs/, where the local copy of the issue lives",
};

/** A string flag's value; `required` turns its absence into a usage error. */
export function text(input: Input, name: string, verb: string, required: true): string;
export function text(
  input: Input,
  name: string,
  verb: string,
  required?: false,
): string | undefined;
export function text(
  input: Input,
  name: string,
  verb: string,
  required = false,
): string | undefined {
  const value = input.flags[name];
  if (typeof value === "string") return value;
  if (!required) return undefined;
  throw new CliError(
    "usage/missing-argument",
    `bdk tracker ${verb} needs --${name}`,
    `Run bdk tracker ${verb} --help for its flags.`,
  );
}
