import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.CSHARP_SDK,
  description: 'Official C# SDK maintainers',
  github: { team: 'csharp-sdk', parent: ROLE_IDS.SDK_MAINTAINERS },
  discord: { role: 'c# sdk maintainers (synced)' },
  members: [
    'davidortinau',
    'eiriktsarpalis',
    'halter73',
    'jeffhandley',
    'jozkee',
    'pranavsenthilnathan',
    'stephentoub',
    'tarekgh',
  ],
} satisfies RoleDefinition;
