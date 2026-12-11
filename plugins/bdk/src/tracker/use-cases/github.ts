// What every `bdk tracker` command needs: the tracker settings, the repository and a counted
// connection to GitHub through gh (`docs/bdk/concepts/tracker-specs.md`).

import { loadConfig } from "../../config/index.ts";
import type { ConfigDeps } from "../../config/index.ts";
import { CliError } from "../../shared/cli/index.ts";
import { formatRepo, parseRef, parseRepo, repoOfRemote } from "../domain/ref.ts";
import type { IssueRef, Repo } from "../domain/ref.ts";

/** What the tracker slice needs from the OS, injected by `src/main.ts`. */
export interface TrackerDeps extends ConfigDeps {
  /** Runs `gh <args>` in `cwd` with `input` on stdin: `gh` of `shared/gh` or a fake in tests. */
  readonly gh: (cwd: string, args: readonly string[], input?: string) => string;
  /** Runs `git <args>` in `cwd`: only to read the `origin` remote. */
  readonly git: (cwd: string, args: readonly string[]) => string;
}

export interface GitHub {
  readonly root: string;
  /** The repository of `tracker.address`, else of the `origin` remote. */
  readonly repo: Repo;
  /** `tracker.publish`: where the BDK documents go, comments or issue artifacts (ADR-0045). */
  readonly publish: "comments" | "artifacts";
  /** Runs one GraphQL document and returns its `data`. */
  graphql(query: string, variables: Readonly<Record<string, unknown>>): unknown;
  /** Runs one REST call, with a JSON body but for GET, and returns its parsed answer. */
  rest(method: "GET" | "POST" | "PATCH", path: string, body?: unknown): unknown;
  /** The API calls made so far. */
  calls(): number;
}

function settingsOf(deps: TrackerDeps): {
  readonly root: string;
  readonly kind: string;
  readonly address: string | undefined;
  readonly publish: "comments" | "artifacts";
} {
  const config = loadConfig(deps);
  if (config.status === "not-configured") {
    throw new CliError(
      "env/not-configured",
      `BDK is not configured in ${config.root}: missing ${config.missing.join(" and ")}`,
      "Run /bdk:setup.",
    );
  }
  if (config.status === "invalid") {
    const [first] = config.problems;
    throw new CliError(
      "env/config-invalid",
      `the BDK configuration is invalid${first === undefined ? "" : `: ${first.key}: ${first.message} (${first.file})`}`,
      "Run bdk config check.",
    );
  }
  const { kind, address, publish } = config.settings.tracker;
  return { root: config.root, kind, address, publish };
}

function repoOf(deps: TrackerDeps, root: string, address: string | undefined): Repo {
  if (address !== undefined) {
    const repo = parseRepo(address);
    if (repo === undefined) {
      throw new CliError(
        "env/config-invalid",
        `tracker.address is ${address}, not owner/repo`,
        "Set it with bdk config set tracker.address <owner>/<repo>.",
      );
    }
    return repo;
  }
  let url: string;
  try {
    url = deps.git(root, ["remote", "get-url", "origin"]).trim();
  } catch {
    url = "";
  }
  const repo = repoOfRemote(url);
  if (repo === undefined) {
    throw new CliError(
      "env/no-repository",
      url === ""
        ? "no tracker.address and no origin remote: no GitHub repository to use"
        : `no tracker.address, and the origin remote ${url} is not a GitHub repository`,
      "Set it with bdk config set tracker.address <owner>/<repo>.",
    );
  }
  return repo;
}

/** The gh error as a CLI error: what GitHub said, never a stack. */
function failed(error: unknown): never {
  if (error instanceof CliError) throw error;
  const stderr = (error as { stderr?: unknown }).stderr;
  const message =
    typeof stderr === "string" && stderr.trim() !== ""
      ? stderr.trim()
      : error instanceof Error
        ? error.message
        : String(error);
  throw new CliError(
    "env/tracker-failed",
    `GitHub refused the call: ${message}`,
    "Check gh auth status and the issue reference, and run the command again.",
  );
}

/** The connection to GitHub; fails when `tracker.kind` is not `github`. */
export function connect(deps: TrackerDeps): GitHub {
  const { root, kind, address, publish } = settingsOf(deps);
  if (kind !== "github") {
    throw new CliError(
      "env/tracker-not-github",
      `tracker.kind is ${kind}: bdk tracker reaches GitHub only`,
      "Do this step as tracker.instructions say, with the project's tools.",
    );
  }
  const repo = repoOf(deps, root, address);
  let calls = 0;
  const call = (args: readonly string[], input: string): unknown => {
    calls += 1;
    let out: string;
    try {
      out = deps.gh(root, args, input);
    } catch (error) {
      failed(error);
    }
    try {
      return JSON.parse(out) as unknown;
    } catch {
      throw new CliError("env/tracker-failed", `gh printed no JSON: ${out.slice(0, 200)}`);
    }
  };
  return {
    root,
    repo,
    publish,
    graphql(query, variables) {
      const answer = call(["api", "graphql", "--input", "-"], JSON.stringify({ query, variables }));
      const { data, errors } = answer as { data?: unknown; errors?: { message?: string }[] };
      if (errors !== undefined && errors.length > 0) {
        failed(new Error(errors.map((e) => e.message ?? "unknown error").join("; ")));
      }
      return data;
    },
    rest(method, path, body) {
      if (method === "GET") return call(["api", path, "--method", "GET"], "");
      return call(["api", path, "--method", method, "--input", "-"], JSON.stringify(body));
    },
    calls: () => calls,
  };
}

/** An issue reference, or the usage error that names the forms. */
export function refOf(text: string, repo: Repo): IssueRef {
  const ref = parseRef(text, repo);
  if (ref === undefined) {
    throw new CliError(
      "usage/invalid-argument",
      `${text} is not an issue reference`,
      `Use 42, #42, owner/repo#42 or an issue URL; a bare number is an issue of ${formatRepo(repo)}.`,
    );
  }
  return ref;
}
