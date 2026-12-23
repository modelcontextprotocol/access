import type { OrgRoleAssignment, OrgRoleName } from './orgRoles';
import type { RepositoryAccess, RepositoryPermission } from './repoAccess';
import type { RoleId } from './roleIds';
import type { Role } from './roles';

/**
 * A member of the MCP organization.
 * Members are assigned to roles via memberOf, and the role definitions
 * determine which platforms (GitHub, Discord, Google) they get access to.
 */
export interface Member {
  /** GitHub username */
  github?: string;
  /** Numeric GitHub user ID, confirmed with the member (required for the workspace-sso team) */
  githubUserId?: number;
  /** Numeric ID of a second GitHub login allowed to sign in to this person's Workspace mailbox. */
  additionalSsoGithubUserId?: number;
  /** Email address (for Google Workspace) */
  email?: string;
  /** Discord user ID (snowflake) */
  discord?: string;
  /**
   * npm username (npmjs.com). Only set when the mapping to this member has
   * been verified (e.g. the npm account's registry email matches this member,
   * or the username is identical and the person is a known maintainer).
   * Referenced by src/config/packageAccess.ts and
   * scripts/check-package-drift.ts; not managed by Pulumi.
   */
  npm?: string;
  /**
   * PyPI username (pypi.org). Only set when the mapping to this member has
   * been verified. Declared for audit purposes only — PyPI has no management
   * API, so this is never automated (see packageAccess.ts).
   */
  pypi?: string;
  /** Roles this member belongs to */
  memberOf: readonly RoleId[];
  /** First name (required for Google Workspace user provisioning) */
  firstName?: string;
  /** Last name (required for Google Workspace user provisioning) */
  lastName?: string;
  /** Google Workspace email prefix (e.g., 'david' -> david@modelcontextprotocol.io) */
  googleEmailPrefix?: string;
  /** If true, this user already exists in Google Workspace and should be imported into Pulumi state */
  existingGWSUser?: boolean;
  /** Explicitly skip automatic GWS user provisioning for provisionUser roles */
  skipGoogleUserProvisioning?: boolean;
}

/**
 * Resolve the email a member joins Google groups with.
 * Prefers the provisioned GWS email over the personal email. This is the
 * single source of truth for group-membership emails — src/google.ts uses it
 * to create memberships, and scripts/validate-config.ts uses it to check that
 * external members only appear in roles that opt into allowExternalMembers.
 */
export function resolveGoogleMemberEmail(member: Member): string | undefined {
  return member.googleEmailPrefix
    ? `${member.googleEmailPrefix}@modelcontextprotocol.io`
    : member.email;
}

/**
 * Whether src/google.ts provisions (or, for existingGWSUser, would provision) a
 * Google Workspace account for this member.
 */
export function isProvisionedGoogleUser(member: Member, roleLookup: Map<RoleId, Role>): boolean {
  return (
    !!member.firstName &&
    !!member.lastName &&
    !!member.googleEmailPrefix &&
    !member.skipGoogleUserProvisioning &&
    hasProvisionUserRole(member.memberOf, roleLookup)
  );
}

/**
 * Whether a member with the given roles is eligible for a Google Workspace
 * user account. A member qualifies when any of their roles — or any role
 * reached by walking github.parent chains upward (child team members are
 * members of the parent team on GitHub) — has provisionUser set.
 * Used by src/google.ts to provision accounts and by the validation scripts.
 */
export function hasProvisionUserRole(
  roleIds: readonly RoleId[],
  roleLookup: Map<RoleId, Role>
): boolean {
  const seen = new Set<RoleId>();
  const toProcess = [...roleIds];

  while (toProcess.length > 0) {
    const roleId = toProcess.pop()!;
    if (seen.has(roleId)) continue;
    seen.add(roleId);

    const role = roleLookup.get(roleId);
    if (!role) continue;
    if (role.provisionUser === true) return true;
    if (role.github?.parent) toProcess.push(role.github.parent);
  }

  return false;
}

/**
 * Sort roles by GitHub parent dependency (topological sort).
 * Ensures parent teams are created before child teams.
 *
 * This is necessary because when creating GitHub teams, we need the parent
 * team's ID. If we process roles in arbitrary order, a child team might be
 * processed before its parent, resulting in undefined parentTeamId.
 */
export function sortRolesByGitHubDependency(
  roles: readonly Role[],
  roleLookup: Map<RoleId, Role>
): Role[] {
  const result: Role[] = [];
  const visited = new Set<RoleId>();

  function visit(role: Role): void {
    if (visited.has(role.id)) return;

    // Only process roles with GitHub config
    if (!role.github) {
      visited.add(role.id);
      return;
    }

    // Visit parent first if it exists and has GitHub config
    if (role.github.parent) {
      const parentRole = roleLookup.get(role.github.parent);
      if (parentRole) {
        visit(parentRole);
      }
    }

    visited.add(role.id);
    result.push(role);
  }

  for (const role of roles) {
    visit(role);
  }

  return result;
}

// Re-export for convenience
export { ROLE_IDS, type RoleId } from './roleIds';
export {
  ROLES,
  type Role,
  type GitHubConfig,
  type DiscordConfig,
  type GoogleConfig,
} from './roles';

/** Repository permissions, lowest first. */
const PERMISSION_ORDER: readonly RepositoryPermission[] = [
  'pull',
  'triage',
  'push',
  'maintain',
  'admin',
];

/** Permission each organization role gives on every repository. */
const ORG_ROLE_PERMISSIONS: Record<OrgRoleName, RepositoryPermission> = {
  all_repo_read: 'pull',
  all_repo_triage: 'triage',
  all_repo_write: 'push',
  all_repo_maintain: 'maintain',
  all_repo_admin: 'admin',
  security_manager: 'pull',
};

const rankPermission = (permission: RepositoryPermission | undefined) =>
  permission ? PERMISSION_ORDER.indexOf(permission) : -1;

/**
 * Find team grants that don't do what they say:
 *
 * - A team listed twice on one repository.
 * - A grant below what the team already has is ignored by GitHub. A team has at
 *   least its own organization role, and its ancestors' grants and organization
 *   roles.
 * - A `pull` or `triage` grant equal to what the team inherits adds nothing.
 *   Repeating `push` or higher is allowed, because CODEOWNERS only accepts teams
 *   with their own write access.
 */
export function getTeamGrantErrors(
  repositories: readonly RepositoryAccess[],
  roles: readonly Role[],
  orgRoleAssignments: readonly OrgRoleAssignment[]
): string[] {
  const roleById = new Map<RoleId, Role>(roles.map((role) => [role.id, role]));
  const roleByTeam = new Map<string, Role>();
  for (const role of roles) {
    if (role.github) roleByTeam.set(role.github.team, role);
  }
  const orgPermissions = new Map<string, RepositoryPermission>();
  for (const { team, role } of orgRoleAssignments) {
    const permission = ORG_ROLE_PERMISSIONS[role];
    if (rankPermission(permission) > rankPermission(orgPermissions.get(team))) {
      orgPermissions.set(team, permission);
    }
  }

  const errors: string[] = [];
  for (const repo of repositories) {
    const granted = new Map<string, RepositoryPermission>();
    for (const { team, permission } of repo.teams) {
      if (granted.has(team)) {
        errors.push(`Repository "${repo.repository}" grants access to team "${team}" twice`);
      }
      granted.set(team, permission);
    }

    for (const [team, permission] of granted) {
      const grant = `Repository "${repo.repository}" grants "${permission}" to team "${team}"`;
      const own = orgPermissions.get(team);
      if (rankPermission(permission) < rankPermission(own)) {
        errors.push(`${grant}, but its organization role gives it "${own}"`);
      }

      let inherited: RepositoryPermission | undefined;
      let source: string | undefined;
      if (permission === own && rankPermission(permission) < rankPermission('push')) {
        errors.push(`${grant}, which its organization role already gives it`);
      }
      const visited = new Set<RoleId>();
      let parentId = roleByTeam.get(team)?.github?.parent;
      while (parentId && !visited.has(parentId)) {
        visited.add(parentId);
        const ancestor = roleById.get(parentId)?.github;
        if (!ancestor) break;
        for (const candidate of [granted.get(ancestor.team), orgPermissions.get(ancestor.team)]) {
          if (rankPermission(candidate) > rankPermission(inherited)) {
            inherited = candidate;
            source = ancestor.team;
          }
        }
        parentId = ancestor.parent;
      }
      if (rankPermission(permission) < rankPermission(inherited)) {
        errors.push(
          `${grant}, but its ancestor team "${source}" has "${inherited}", which child teams inherit`
        );
      } else if (permission === inherited && rankPermission(permission) < rankPermission('push')) {
        errors.push(`${grant}, which it already inherits from its ancestor team "${source}"`);
      }
    }
  }
  return errors;
}
