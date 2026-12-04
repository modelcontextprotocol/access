import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.REGISTRY_COLLABORATORS,
  description: 'Registry working group collaborators',
  // No parent team: must not inherit registry-wg's admin on registry
  github: { team: 'registry-collaborators' },
  discordImplies: [ROLE_IDS.REGISTRY_MAINTAINERS],
  provisionUser: true,
  members: ['pree-dew'],
} satisfies RoleDefinition;
