import { lstatSync } from 'node:fs';
import { join } from 'node:path';
import { membersSchema, roleSchema, userIdSchema, userSchema } from '../schemas/roster';
import type { RoleConfig, User } from '../schemas/roster';
import { directoryEntries, readRosterToml } from './readToml';
import { ROLE_IDS, type RoleId } from './roleIds';
import type { Role } from './roles';
import type { Member } from './utils';

const CONFIG_ROOT = join(__dirname, '../../config');

export interface RoleDefinition extends Role {
  members: readonly string[];
}

export interface RoleEntry {
  id: RoleId;
  config: RoleConfig;
  members: readonly string[];
}

export function buildRoleDefinitions(entries: readonly RoleEntry[]): RoleDefinition[] {
  const byId = new Map<RoleId, RoleEntry>();
  const parents = new Map<RoleId, RoleId>();
  for (const entry of entries) {
    if (byId.has(entry.id)) throw new Error(`Duplicate role ID "${entry.id}"`);
    byId.set(entry.id, entry);
  }
  for (const { id, config } of entries) {
    for (const child of config.github?.children ?? []) {
      if (!byId.get(child)?.config.github) throw new Error(`Unknown GitHub child "${child}"`);
      if (parents.has(child)) throw new Error(`Multiple parents for GitHub child "${child}"`);
      parents.set(child, id);
    }
    for (const implied of config.discordImplies ?? []) {
      if (!byId.has(implied)) throw new Error(`Unknown Discord implication "${implied}"`);
    }
  }
  for (const { id } of entries) {
    const visited = new Set<RoleId>();
    let current: RoleId | undefined = id;
    while (current !== undefined) {
      if (visited.has(current)) throw new Error(`GitHub hierarchy cycle at "${current}"`);
      visited.add(current);
      current = parents.get(current);
    }
  }
  // Providers key on these names, so a copied one could give people the wrong role.
  const names = new Map<string, RoleId>();
  for (const { id, config } of entries) {
    for (const [label, name] of [
      ['GitHub team', config.github?.team],
      ['Discord role', config.discord?.role],
      ['Google group', config.google?.group],
    ]) {
      if (!name) continue;
      const key = `${label} "${name.toLowerCase()}"`;
      const previous = names.get(key);
      if (previous) throw new Error(`Duplicate ${key} in roles/${previous} and roles/${id}`);
      names.set(key, id);
    }
  }
  return entries.map(({ id, config, members }) => {
    const { github, ...rest } = config;
    const parent = parents.get(id);
    return {
      id,
      ...rest,
      ...(github ? { github: { team: github.team, ...(parent ? { parent } : {}) } } : {}),
      members,
    };
  });
}

export function loadRoleDefinitions(root = CONFIG_ROOT): RoleDefinition[] {
  if (!lstatSync(root).isDirectory()) throw new Error('Invalid config root');
  const directory = join(root, 'roles');
  if (!lstatSync(directory).isDirectory()) throw new Error('Invalid roles directory');
  const entries = new Map<RoleId, RoleEntry>();
  for (const name of directoryEntries(directory, 'directory')) {
    const id = name as RoleId;
    if (!Object.values(ROLE_IDS).includes(id)) throw new Error(`Unknown role ID "${id}"`);
    const path = join(directory, name);
    const files = directoryEntries(path, 'file');
    if (files.join(',') !== 'members.toml,role.toml') {
      throw new Error(`Unexpected files in role "${id}"`);
    }
    entries.set(id, {
      id,
      config: roleSchema.parse(readRosterToml(path, 'role.toml')),
      members: membersSchema.parse(readRosterToml(path, 'members.toml')).members,
    });
  }

  return buildRoleDefinitions(
    Object.values(ROLE_IDS).map((id) => {
      const entry = entries.get(id);
      if (!entry) throw new Error(`Missing role "${id}"`);
      return entry;
    })
  );
}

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
      throw new Error(`Duplicate ${label} "${key}" in users/${previous}.toml and users/${id}.toml`);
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
        throw new Error(`Duplicate member "${id}" in roles/${role.id}/members.toml`);
      }
      seenMembers.add(id);
      const member = users.get(id);
      if (!member) throw new Error(`Unknown user "${id}" in roles/${role.id}/members.toml`);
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

export function loadMembers(roles: readonly RoleDefinition[], root = CONFIG_ROOT): Member[] {
  if (!lstatSync(root).isDirectory()) throw new Error('Invalid config root');
  const directory = join(root, 'users');
  if (!lstatSync(directory).isDirectory()) throw new Error('Invalid users directory');
  const entries: UserEntry[] = directoryEntries(directory, 'file').map((file) => {
    if (!file.endsWith('.toml')) throw new Error(`Unexpected user file: ${file}`);
    return {
      id: userIdSchema.parse(file.slice(0, -5)),
      user: userSchema.parse(readRosterToml(directory, file)),
    };
  });
  return buildMembers(entries, roles);
}
