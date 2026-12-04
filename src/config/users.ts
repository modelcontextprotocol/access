import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROLE_DEFINITIONS, type RoleDefinition } from './roles';
import type { RoleId } from './roleIds';
import type { Member } from './utils';

/** Identity details only. Direct role memberships are declared in roles/<id>.ts. */
export type User = Omit<Member, 'memberOf'> & { memberOf?: never };

export interface UserEntry {
  id: string;
  user: User;
}

type IdentitySelector = (user: User) => string | number | undefined;

const uniqueKeys: Record<string, IdentitySelector> = {
  github: (u) => u.github?.toLowerCase(),
  githubUserId: (u) => u.githubUserId,
  discord: (u) => u.discord,
  email: (u) => u.email?.toLowerCase(),
  googleEmailPrefix: (u) => u.googleEmailPrefix?.toLowerCase(),
  npm: (u) => u.npm?.toLowerCase(),
  pypi: (u) => u.pypi?.toLowerCase().replace(/[-_.]+/g, '-'),
};

/** Fail closed before any provisioning or cleanup can consume invalid data. */
export function buildMembers(
  entries: readonly UserEntry[],
  roles: readonly RoleDefinition[]
): Member[] {
  const users = new Map<string, Member>();
  const identities = new Map<string, Map<string | number, string>>();
  const emails = new Map<string, string>();

  function claim(
    index: Map<string | number, string>,
    key: string | number,
    id: string,
    label: string
  ): void {
    const previous = index.get(key);
    if (previous !== undefined && previous !== id) {
      throw new Error(
        `Duplicate ${label} "${key}" in users/${previous}.ts and users/${id}.ts`
      );
    }
    index.set(key, id);
  }

  for (const { id, user } of entries) {
    if (!/^[a-z0-9][a-z0-9@._+-]*$/.test(id)) {
      throw new Error(`Invalid user ID "${id}" (use a lowercase, filename-safe ID)`);
    }
    if (users.has(id)) throw new Error(`Duplicate user ID "${id}"`);
    if (!user.github && !user.discord && !user.email) {
      throw new Error(`User "${id}" must have a GitHub, Discord or email identity`);
    }
    if ('memberOf' in user) {
      throw new Error(`User "${id}" must declare memberships in role files, not memberOf`);
    }

    for (const [label, selector] of Object.entries(uniqueKeys)) {
      const key = selector(user);
      if (key === undefined) continue;
      const index = identities.get(label) ?? new Map<string | number, string>();
      claim(index, key, id, label);
      identities.set(label, index);
    }

    if (user.email) claim(emails, user.email.toLowerCase(), id, 'email identity');
    if (user.googleEmailPrefix) {
      claim(
        emails,
        `${user.googleEmailPrefix.toLowerCase()}@modelcontextprotocol.io`,
        id,
        'email identity'
      );
    }
    users.set(id, { ...user, memberOf: [] });
  }

  const seenRoles = new Set<RoleId>();
  for (const role of roles) {
    if (seenRoles.has(role.id)) throw new Error(`Duplicate role ID "${role.id}"`);
    seenRoles.add(role.id);
    const seenMembers = new Set<string>();
    for (const id of role.members) {
      if (seenMembers.has(id)) {
        throw new Error(`Duplicate member "${id}" in roles/${role.id}.ts`);
      }
      seenMembers.add(id);
      const member = users.get(id);
      if (!member) throw new Error(`Unknown user "${id}" in roles/${role.id}.ts`);
      member.memberOf = [...member.memberOf, role.id];
    }
  }

  return [...users.values()].sort((a, b) => {
    // Keep GitHub users first, ordered by login, for existing consumers.
    if (a.github && b.github) {
      const x = a.github.toLowerCase();
      const y = b.github.toLowerCase();
      return x < y ? -1 : x > y ? 1 : 0;
    }
    return Number(!a.github) - Number(!b.github);
  });
}

const directory = join(__dirname, 'users');
const entries: UserEntry[] = readdirSync(directory)
  .sort()
  .map((file) => {
    if (!file.endsWith('.ts')) throw new Error(`Unexpected file in users/: ${file}`);
    return {
      id: file.slice(0, -3),
      user: (require(join(directory, file)) as { default: User }).default,
    };
  });

/** Compatibility view consumed by GitHub, Discord, Google and validation scripts. */
export const MEMBERS: readonly Member[] = buildMembers(entries, ROLE_DEFINITIONS);
