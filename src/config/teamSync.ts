import { ROLES, type Role } from './roles';
import { MEMBERS } from './users';
import type { Member } from './utils';

/** A GitHub team's direct members and its pending invitations. */
export interface TeamState {
  team: string;
  members: string[];
  invited: string[];
}

export interface Removal {
  team: string;
  login: string;
}

export interface RemovalPlan {
  removals: Removal[];
  /** Teams left alone, with the reason */
  skipped: string[];
}

/** Most removals one deploy may make. More than this likely means a mistake in the config. */
export const MAX_REMOVALS = 20;

/** The logins that the role files put directly in each GitHub team, in lower case. */
export function declaredTeamMembers(
  members: readonly Member[] = MEMBERS,
  roles: readonly Role[] = ROLES
): Map<string, Set<string>> {
  const declared = new Map<string, Set<string>>();
  for (const role of roles) {
    if (!role.github) continue;
    const logins = declared.get(role.github.team) ?? new Set<string>();
    for (const m of members) {
      if (m.github && m.memberOf.includes(role.id)) logins.add(m.github.toLowerCase());
    }
    declared.set(role.github.team, logins);
  }
  return declared;
}

/**
 * The people to remove: in a managed team, but not put there by the role files. A team that lacks
 * someone the role files declare is skipped. That person may have renamed their account, and would
 * then look like someone undeclared.
 */
export function planRemovals(
  live: readonly TeamState[],
  declared: Map<string, Set<string>> = declaredTeamMembers()
): RemovalPlan {
  const plan: RemovalPlan = { removals: [], skipped: [] };
  for (const { team, members, invited } of live) {
    const logins = declared.get(team);
    if (!logins) continue;
    const present = [...members, ...invited];
    const presentLogins = new Set(present.map((login) => login.toLowerCase()));
    const extra = present.filter((login) => !logins.has(login.toLowerCase()));
    if (extra.length === 0) continue;
    const missing = [...logins].filter((login) => !presentLogins.has(login));
    if (missing.length > 0) {
      plan.skipped.push(`${team}: ${missing.join(', ')} not found in the team`);
    } else {
      plan.removals.push(...extra.map((login) => ({ team, login })));
    }
  }
  return plan;
}

export function assertSafeToRemove(removals: readonly Removal[], max = MAX_REMOVALS): void {
  if (removals.length > max) {
    throw new Error(
      `${removals.length} removals is over the limit of ${max}, so nothing was removed. ` +
        'Add the people to the relevant role files, or remove them in GitHub.'
    );
  }
}
