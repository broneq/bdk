// Issue references and repositories on GitHub (`docs/bdk/concepts/tracker-specs.md`): every
// reference the CLI prints is `owner/repo#N`.

export interface Repo {
  readonly owner: string;
  readonly name: string;
}

export interface IssueRef extends Repo {
  readonly number: number;
}

const NAME = /^[A-Za-z0-9_.-]+$/;

/** `owner/repo` (a trailing `.git` dropped), else undefined. */
export function parseRepo(text: string): Repo | undefined {
  const [owner, name, ...rest] = text
    .trim()
    .replace(/\.git$/, "")
    .split("/");
  if (owner === undefined || name === undefined || rest.length > 0) return undefined;
  return NAME.test(owner) && NAME.test(name) ? { owner, name } : undefined;
}

/** The repository of a GitHub remote URL (https, ssh or scp form), else undefined. */
export function repoOfRemote(url: string): Repo | undefined {
  const match =
    /^(?:https?:\/\/(?:[^@/]+@)?github\.com\/|ssh:\/\/git@github\.com\/|git@github\.com:)([^/]+\/[^/]+?)\/?$/.exec(
      url.trim(),
    );
  return match?.[1] === undefined ? undefined : parseRepo(match[1]);
}

/**
 * An issue reference: `42`, `#42`, `owner/repo#42` or an issue URL; a bare number belongs to
 * `repo`. Undefined when the text is none of these.
 */
export function parseRef(text: string, repo: Repo): IssueRef | undefined {
  const trimmed = text.trim();
  const bare = /^#?([1-9]\d*)$/.exec(trimmed);
  if (bare?.[1] !== undefined) return { ...repo, number: Number(bare[1]) };
  const full =
    /^([^/\s#]+\/[^/\s#]+)#([1-9]\d*)$/.exec(trimmed) ??
    /^https:\/\/github\.com\/([^/]+\/[^/]+)\/issues\/([1-9]\d*)\/?$/.exec(trimmed);
  if (full?.[1] === undefined || full[2] === undefined) return undefined;
  const parsed = parseRepo(full[1]);
  return parsed === undefined ? undefined : { ...parsed, number: Number(full[2]) };
}

export function formatRef(ref: IssueRef): string {
  return `${ref.owner}/${ref.name}#${String(ref.number)}`;
}

export function formatRepo(repo: Repo): string {
  return `${repo.owner}/${repo.name}`;
}
