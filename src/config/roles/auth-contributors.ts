import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.AUTH_CONTRIBUTORS,
  description: 'Auth extension contributors with write access to ext-auth',
  // No parent team: a child team inherits its parent's repository access.
  // Nesting under auth-maintainers would grant admin on ext-auth, and nesting
  // under members would grant push on modelcontextprotocol. This role grants
  // push on ext-auth only (repoAccess.ts).
  github: { team: 'auth-contributors' },
  // GitHub only
  members: ['max-stytch', 'nbarbettini', 'pieterkas'],
} satisfies RoleDefinition;
