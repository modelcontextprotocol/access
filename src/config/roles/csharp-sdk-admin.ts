import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.CSHARP_SDK_ADMIN,
  description: 'C# SDK repository admins',
  github: { team: 'csharp-sdk-admin', parent: ROLE_IDS.CSHARP_SDK },
  // GitHub only - for repo admin access
  members: [
    'davidortinau',
    'dend',
    'halter73',
    'jeffhandley',
    'localden',
    'pranavsenthilnathan',
    'stephentoub',
    'tarekgh',
  ],
} satisfies RoleDefinition;
