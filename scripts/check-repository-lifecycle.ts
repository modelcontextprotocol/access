import { execFileSync } from 'node:child_process';
import { REPOSITORY_PATH } from '../src/config/repositories';
import { parseRosterToml } from '../src/config/readToml';
import { REPOSITORY_ACCESS, type RepositoryAccess } from '../src/config/repoAccess';
import { repositorySettingsSchema } from '../src/schemas/github';

// Compare against the base tree without checking out or executing its code.
// A new directory is allowed. Existing Pulumi identities require an explicit
// migration plan and a reviewed change to this guard before they can move.
export function checkRepositoryLifecycle(
  base: readonly Pick<RepositoryAccess, 'repository' | 'settings'>[],
  proposed: readonly RepositoryAccess[]
): void {
  const byName = new Map(proposed.map((repo) => [repo.repository, repo]));
  for (const { repository, settings } of base) {
    const next = byName.get(repository);
    if (!next) throw new Error(`Removing or renaming ${repository} requires a lifecycle migration`);
    if (!!settings !== !!next.settings) {
      throw new Error(
        `Changing management of ${repository} requires an explicit import or retirement`
      );
    }
    if (settings?.template !== next.settings?.template) {
      throw new Error(`The template of ${repository} can only be set at creation`);
    }
  }
}

if (require.main === module) {
  const sha = process.argv[2];
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error('Expected the PR base commit SHA');
  const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' });
  const files = new Set(
    git('ls-tree', '-rz', '--name-only', sha, '--', REPOSITORY_PATH).split('\0')
  );
  const base = [];
  for (const file of files) {
    if (!file.endsWith('/access.toml')) continue;
    const directory = file.slice(0, -'/access.toml'.length);
    const repository = directory.slice(REPOSITORY_PATH.length + 1);
    const resource = `${directory}/resource.toml`;
    const settings = files.has(resource)
      ? repositorySettingsSchema.parse(parseRosterToml(git('show', `${sha}:${resource}`)))
      : undefined;
    base.push({ repository, settings });
  }
  checkRepositoryLifecycle(base, REPOSITORY_ACCESS);
}
