import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.ACCESS_MAINTAINERS,
  description: 'Write access to the access repository',
  // No parent team: must not inherit steering-committee repo permissions
  github: { team: 'access-maintainers' },
  // GitHub only
  members: ['felixweinberger', 'maxisbey'],
} satisfies RoleDefinition;
