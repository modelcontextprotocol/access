import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.CONFORMANCE_AUTH,
  description: 'Conformance authorization-server code owners',
  github: { team: 'conformance-auth' },
  // GitHub only - for CODEOWNERS in the conformance repo
  members: ['pcarleton', 'tnorimat'],
} satisfies RoleDefinition;
