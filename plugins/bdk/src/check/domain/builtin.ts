// The checks of BDK's own living documentation (ADR-0028), planned by `bdk check prepare` as lint
// items next to the project's `tools.lint` (ADR-0011), each only when its input exists.

/** The `docs` settings a built-in check reads its input path from (ADR-0028). */
export interface Docs {
  readonly adr: { readonly dir: string };
  readonly architecture: string;
}

export interface Builtin {
  /** The item's id; `bdk-` keeps it apart from the project's own ids. */
  readonly id: string;
  /** The arguments of the `bdk` call. */
  readonly args: string;
  /** The root-relative file or directory the check reads; absent, the item is not planned. */
  readonly input: (docs: Docs) => string;
}

export const BUILTINS: readonly Builtin[] = [
  { id: "bdk-adr", args: "adr check", input: (docs) => docs.adr.dir },
  { id: "bdk-arch", args: "arch check", input: (docs) => docs.architecture },
];
