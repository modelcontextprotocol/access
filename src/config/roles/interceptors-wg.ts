import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.INTERCEPTORS_WG,
  description: 'Interceptors Working Group',
  github: { team: 'interceptors-wg', parent: ROLE_IDS.WORKING_GROUPS },
  discord: { role: 'interceptors working group (synced)' },
  members: [
    'degiorgio',
    'imfing',
    'jeongukjae',
    'monikaicampbell',
    'nitsanh',
    'olaservo',
    'pederhp',
    'pradyut',
    'sambhav',
    'stevenrchen',
  ],
} satisfies RoleDefinition;
