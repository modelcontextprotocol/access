import { lstatSync } from 'node:fs';
import { join } from 'node:path';
import { repositoryAccessSchema, repositorySettingsSchema } from '../schemas/github';
import { directoryEntries, readRosterToml } from './readToml';
import type { RepositoryAccess } from './repoAccess';
import type { Role } from './roles';

export const REPOSITORY_PATH = 'config/resources/github/repositories';

export function loadRepositories(
  roles: readonly Role[],
  root = join(__dirname, '../..')
): RepositoryAccess[] {
  const teams = new Map<string, string>();
  for (const role of roles) {
    if (role.github) teams.set(role.id, role.github.team);
  }

  // Check each component before descending. A symlink in an ancestor would
  // otherwise bypass the file reader's O_NOFOLLOW check.
  let directory = root;
  for (const part of REPOSITORY_PATH.split('/')) {
    directory = join(directory, part);
    if (!lstatSync(directory).isDirectory()) throw new Error(`Invalid directory: ${directory}`);
  }
  const names = directoryEntries(directory, 'directory');
  if (!names.length) throw new Error('Empty GitHub repository configuration');

  return names.map((repository) => {
    // The organization profile repository is the one supported dot directory.
    if (repository !== '.github' && !/^[a-z0-9][a-z0-9._-]{0,99}$/.test(repository)) {
      throw new Error(`Invalid GitHub repository name: ${repository}`);
    }

    const path = join(directory, repository);
    const files = directoryEntries(path, 'file');
    if (
      files[0] !== 'access.toml' ||
      files.length > 2 ||
      (files.length === 2 && files[1] !== 'resource.toml')
    ) {
      throw new Error(`Expected access.toml and optional resource.toml in ${path}`);
    }

    try {
      const access = repositoryAccessSchema.parse(readRosterToml(path, 'access.toml'));
      // Preserve grant order in the provider input, even when slugs differ from role IDs.
      const grants = Object.entries(access.roles).map(([id, permission]) => {
        const team = teams.get(id);
        if (!team) throw new Error(`Role "${id}" has no GitHub team`);
        return { team, permission };
      });
      if (!files.includes('resource.toml')) return { repository, teams: grants };

      const settings = repositorySettingsSchema.parse(readRosterToml(path, 'resource.toml'));
      if (repository === '.github') throw new Error('.github must remain access-only');
      if (!settings.description.trim()) throw new Error('Empty repository description');
      if (!grants.some((grant) => grant.permission === 'admin')) {
        throw new Error('Managed repository needs a team with admin access');
      }
      if (
        settings.template &&
        (settings.template === repository || !names.includes(settings.template))
      ) {
        throw new Error(`Invalid repository template: ${settings.template}`);
      }
      return { repository, teams: grants, settings };
    } catch (error) {
      throw new Error(`Invalid GitHub repository "${repository}": ${error}`);
    }
  });
}
