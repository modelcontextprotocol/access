import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.AUTH_FINE_GRAINED_AUTHZ_WG,
  description: 'Auth Fine-Grained Authorization Working Group',
  github: { team: 'auth-wg-fine-grained-authz', parent: ROLE_IDS.WORKING_GROUPS },
  discord: { role: 'auth fine-grained authorization working group (synced)' },
  members: [],
} satisfies RoleDefinition;
