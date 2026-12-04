import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROLE_IDS, type RoleId } from './roleIds';
import type { DiscordRolePermission } from './discordPermissions';

/**
 * GitHub team configuration
 */
export interface GitHubConfig {
  /** Team name (usually matches role ID) */
  team: string;
  /** Parent team role ID */
  parent?: RoleId;
}

/**
 * Discord role configuration
 */
export interface DiscordConfig {
  /** Display name in Discord (can have spaces) */
  role: string;
  /**
   * Permissions Pulumi grants on this role (allowlist in discordPermissions.ts).
   * Omit to leave the role's permissions entirely untouched. Pulumi only owns the
   * bits listed here: other permissions set by hand in Discord are preserved, and
   * removing an entry later revokes just that permission.
   */
  permissions?: readonly DiscordRolePermission[];
}

/**
 * Google Workspace group configuration
 */
export interface GoogleConfig {
  /** Group name (used as prefix for @modelcontextprotocol.io email) */
  group: string;
  /** If true, accepts emails from anyone including external users */
  isEmailGroup?: boolean;
  /**
   * Opt-in for groups that intentionally include non-@modelcontextprotocol.io
   * members. Defaults to false. Must stay declared on the GroupSettings
   * resource: the provider resets an omitted field to false on every apply,
   * after which Google silently purges external members (#133 incident).
   */
  allowExternalMembers?: boolean;
}

/**
 * Role definition with platform-specific configurations.
 * A role only exists on platforms where it has a config key.
 */
export interface Role {
  id: RoleId;
  description: string;
  github?: GitHubConfig;
  discord?: DiscordConfig;
  google?: GoogleConfig;
  /**
   * If true, members of this role — directly, or via a role that nests under
   * it through github.parent (child team members are members of the parent
   * team on GitHub) — may opt in to a Google Workspace user account by adding
   * firstName/lastName/googleEmailPrefix to their user file.
   */
  provisionUser?: boolean;
  /**
   * Roles that are implied for Discord membership.
   * If a user has this role, they automatically get the implied roles' Discord roles too.
   * This is separate from GitHub parent relationships and allows Discord-specific hierarchy.
   */
  discordImplies?: readonly RoleId[];
}

/** A role file is the single source of truth for its direct memberships. */
export interface RoleDefinition extends Role {
  members: readonly string[];
}

const directory = join(__dirname, 'roles');
const definitions = new Map<RoleId, RoleDefinition>();
for (const file of readdirSync(directory).sort()) {
  if (!file.endsWith('.ts')) throw new Error(`Unexpected file in roles/: ${file}`);
  const role = (require(join(directory, file)) as { default: RoleDefinition }).default;
  if (file !== `${role.id}.ts`) {
    throw new Error(`Role ID "${role.id}" does not match roles/${file}`);
  }
  if (definitions.has(role.id)) throw new Error(`Duplicate role ID "${role.id}"`);
  if (!Object.values(ROLE_IDS).includes(role.id)) {
    throw new Error(`Unknown role ID "${role.id}" in roles/${file}`);
  }
  definitions.set(role.id, role);
}

/** Load every declared role, including roles with no direct members. */
export const ROLE_DEFINITIONS: readonly RoleDefinition[] = Object.values(ROLE_IDS).map((id) => {
  const role = definitions.get(id);
  if (!role) throw new Error(`Missing roles/${id}.ts`);
  return role;
});

/** Compatibility view of role configuration without membership lists. */
export const ROLES: readonly Role[] = ROLE_DEFINITIONS.map(({ members, ...role }) => role);


/**
 * Get a role by ID
 */
export function getRole(id: RoleId): Role | undefined {
  return ROLES.find((r) => r.id === id);
}

/**
 * Get all roles that exist on a specific platform
 */
export function getRolesForPlatform(platform: 'github' | 'discord' | 'google'): Role[] {
  return ROLES.filter((r) => r[platform] !== undefined);
}

/**
 * Build a lookup map of roles by ID
 */
export function buildRoleLookup(): Map<RoleId, Role> {
  return new Map(ROLES.map((r) => [r.id, r]));
}
