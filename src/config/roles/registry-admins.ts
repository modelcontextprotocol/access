import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.REGISTRY_ADMINS,
  description: 'Registry administrators',
  // The registry checks this team when an admin signs in.
  // No parent team, and must not be a parent: members of child teams would count too
  github: { team: 'registry-admins' },
  members: ['dsp-ant', 'localden', 'rdimitrov'],
} satisfies RoleDefinition;
