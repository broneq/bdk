// The module map of a project's C4 architecture doc (ADR-0028, "C4 architecture docs"): the
// `yaml bdk-architecture` block of the doc, read and checked. Level 1 and 2 are the system, the
// people, the external systems and the containers; level 3 is only the modules with their
// responsibility, path and the modules they use. Faults are values, so one call reports them all.

import { parse, YAMLParseError } from "yaml";
import { z } from "zod";

/** The info string of the fenced block that holds the map. */
export const MAP_INFO = "yaml bdk-architecture";

const ID = /^[a-z0-9][a-z0-9-]*$/;
const id = z.string().regex(ID, "must be kebab-case (a-z, 0-9, -)");
const text = z.string().trim().min(1, "must not be empty");
const path = text
  .refine(
    (value) =>
      !value.startsWith("/") &&
      !/^[A-Za-z]:/.test(value) &&
      !value.split(/[\\/]/).some((part) => part === ".." || part === "."),
    "must be a path relative to the project root, without . or ..",
  )
  .transform((value) => value.replace(/\/+$/, ""));
const source = text.refine(
  (value) => !value.includes("**"),
  "takes one directory level per segment; ** is not allowed",
);

const use = z.union([id, z.strictObject({ to: id, label: text })]);
const uses = z.array(use).default([]);

const mapSchema = z.strictObject({
  system: z.strictObject({ id, name: text, description: text, uses }),
  people: z.array(z.strictObject({ id, name: text, description: text, uses })).default([]),
  externals: z.array(z.strictObject({ id, name: text, description: text, uses })).default([]),
  containers: z
    .array(z.strictObject({ id, name: text, technology: text.optional(), description: text, uses }))
    .default([]),
  modules: z
    .array(z.strictObject({ id, path, responsibility: text, container: id.optional(), uses }))
    .default([]),
  sources: z.array(source).optional(),
});

type Raw = z.infer<typeof mapSchema>;

export interface Use {
  readonly to: string;
  readonly label: string | null;
}

export interface Element {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly uses: readonly Use[];
}

export interface Container extends Element {
  readonly technology: string | null;
}

export interface Module {
  readonly id: string;
  readonly path: string;
  readonly responsibility: string;
  /** The id of the container the module belongs to; null when the map lists no container. */
  readonly container: string | null;
  readonly uses: readonly Use[];
}

export interface ModuleMap {
  readonly system: Element;
  readonly people: readonly Element[];
  readonly externals: readonly Element[];
  readonly containers: readonly Container[];
  readonly modules: readonly Module[];
  /**
   * Directory globs, relative to the project root, whose every match must belong to a module;
   * `!` before a glob leaves its matches out. Null when the map sets none.
   */
  readonly sources: readonly string[] | null;
}

export type ReadMap =
  | { readonly status: "no-map" }
  | { readonly status: "invalid"; readonly faults: readonly string[] }
  | { readonly status: "ok"; readonly map: ModuleMap };

/** The text of every fenced block of the doc whose info string is `yaml bdk-architecture`. */
export function mapBlocks(doc: string): readonly string[] {
  const blocks: string[] = [];
  const lines = doc.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const open = /^ {0,3}(`{3,}|~{3,})\s*(.*?)\s*$/.exec(lines[i] ?? "");
    if (open === null) continue;
    const [, fence = "", info = ""] = open;
    const body: string[] = [];
    let end = i + 1;
    for (; end < lines.length; end += 1) {
      const line = lines[end] ?? "";
      const close = /^ {0,3}(`{3,}|~{3,})\s*$/.exec(line)?.[1];
      if (close !== undefined && close.startsWith(fence.charAt(0)) && close.length >= fence.length)
        break;
      body.push(line);
    }
    if (info.split(/\s+/).join(" ") === MAP_INFO) blocks.push(`${body.join("\n")}\n`);
    i = end;
  }
  return blocks;
}

const usesOf = (raw: Raw["people"][number]["uses"]): readonly Use[] =>
  raw.map((each) =>
    typeof each === "string" ? { to: each, label: null } : { to: each.to, label: each.label },
  );

function zodFaults(error: z.ZodError): readonly string[] {
  return error.issues.map((issue) => {
    const where = issue.path.map(String).join(".");
    return where === "" ? issue.message : `${where}: ${issue.message}`;
  });
}

/** True when one path is the other or lies inside it. */
export function nests(a: string, b: string): boolean {
  return a === b || a.startsWith(`${b}/`) || b.startsWith(`${a}/`);
}

const article = (kind: string): string => `${kind === "external" ? "an" : "a"} ${kind}`;

/** The faults between the elements: duplicate ids, unknown or wrong targets, overlapping paths. */
function crossFaults(map: ModuleMap): readonly string[] {
  const faults: string[] = [];
  const kinds = new Map<string, string>();
  const add = (kind: string, each: { readonly id: string }): void => {
    if (kinds.has(each.id)) faults.push(`id ${each.id} is used twice`);
    else kinds.set(each.id, kind);
  };
  add("system", map.system);
  for (const each of map.people) add("person", each);
  for (const each of map.externals) add("external", each);
  for (const each of map.containers) add("container", each);
  for (const each of map.modules) add("module", each);

  const hasContainers = map.containers.length > 0;
  const targets = (from: string, list: readonly Use[], allowed: readonly string[]): void => {
    for (const { to } of list) {
      const kind = kinds.get(to);
      if (kind === undefined) faults.push(`${from} uses ${to}, which the map does not list`);
      else if (!allowed.includes(kind)) {
        const may =
          allowed.length === 0
            ? "with containers listed, a container uses it instead"
            : `it may use only ${allowed.map(article).join(" or ")}`;
        faults.push(`${from} uses ${to}, ${article(kind)}; ${may}`);
      }
    }
  };
  const inside = hasContainers ? "container" : "system";
  targets(`system ${map.system.id}`, map.system.uses, hasContainers ? [] : ["external"]);
  for (const each of map.people) targets(`person ${each.id}`, each.uses, [inside, "external"]);
  for (const each of map.externals) targets(`external ${each.id}`, each.uses, [inside]);
  for (const each of map.containers) {
    targets(`container ${each.id}`, each.uses, ["container", "external"]);
  }

  const containerOf = new Map(map.modules.map((each) => [each.id, each.container]));
  for (const each of map.modules) {
    if (each.container !== null && kinds.get(each.container) !== "container") {
      faults.push(
        `module ${each.id} names container ${each.container}, which the map does not list`,
      );
    }
    for (const { to } of each.uses) {
      if (!containerOf.has(to)) {
        faults.push(`module ${each.id} uses ${to}, which is no module of the map`);
      } else if (containerOf.get(to) !== each.container) {
        faults.push(
          `module ${each.id} uses ${to} of another container; draw that as a use between containers`,
        );
      }
    }
  }
  for (const [index, each] of map.modules.entries()) {
    for (const other of map.modules.slice(index + 1)) {
      if (nests(each.path, other.path)) {
        faults.push(`modules ${each.id} and ${other.id} overlap: ${each.path} and ${other.path}`);
      }
    }
  }
  return faults;
}

/** The module map of the doc, or why it has none. */
export function readMap(doc: string): ReadMap {
  const blocks = mapBlocks(doc);
  if (blocks.length === 0) return { status: "no-map" };
  if (blocks.length > 1) {
    return {
      status: "invalid",
      faults: [`the doc holds ${String(blocks.length)} ${MAP_INFO} blocks; keep one`],
    };
  }
  let value: unknown;
  try {
    value = parse(blocks[0] ?? "");
  } catch (error) {
    if (error instanceof YAMLParseError) {
      return { status: "invalid", faults: [`the map is no valid YAML: ${error.message}`] };
    }
    throw error;
  }
  const parsed = mapSchema.safeParse(value ?? {});
  if (!parsed.success) return { status: "invalid", faults: zodFaults(parsed.error) };
  const raw = parsed.data;

  const faults: string[] = [];
  const only = raw.containers.length === 1 ? (raw.containers[0]?.id ?? null) : null;
  const modules = raw.modules.map((each): Module => {
    let container = each.container ?? null;
    if (raw.containers.length === 0 && container !== null) {
      faults.push(`module ${each.id} names container ${container}, but the map lists no container`);
      container = null;
    } else if (container === null && raw.containers.length > 1) {
      faults.push(`module ${each.id} names no container; the map lists several`);
    } else container ??= only;
    return {
      id: each.id,
      path: each.path,
      responsibility: each.responsibility,
      container,
      uses: usesOf(each.uses),
    };
  });
  const element = (each: Raw["people"][number]): Element => ({
    id: each.id,
    name: each.name,
    description: each.description,
    uses: usesOf(each.uses),
  });
  const map: ModuleMap = {
    system: element(raw.system),
    people: raw.people.map(element),
    externals: raw.externals.map(element),
    containers: raw.containers.map((each) => ({
      ...element(each),
      technology: each.technology ?? null,
    })),
    modules,
    sources: raw.sources ?? null,
  };
  faults.push(...crossFaults(map));
  return faults.length === 0 ? { status: "ok", map } : { status: "invalid", faults };
}
