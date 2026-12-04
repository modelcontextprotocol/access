import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.REGISTRY_MAINTAINERS,
  description: 'Official registry builders and maintainers',
  github: { team: 'registry-wg', parent: ROLE_IDS.WORKING_GROUPS },
  discord: { role: 'registry maintainers (synced)' },
  google: { group: 'registry-wg', allowExternalMembers: true },
  provisionUser: true,
  members: ['bobdickinson', 'rdimitrov', 'tadasant'],
} satisfies RoleDefinition;
