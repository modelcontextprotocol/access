import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.PYTHON_SDK_AUTH,
  description: 'Python SDK auth code owners',
  github: { team: 'python-sdk-auth', parent: ROLE_IDS.PYTHON_SDK },
  // GitHub only - for CODEOWNERS
  members: ['ochafik', 'pcarleton'],
} satisfies RoleDefinition;
