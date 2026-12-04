import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.FILESYSTEMS_WG,
  description: 'Filesystems Working Group',
  github: { team: 'filesystems-wg', parent: ROLE_IDS.WORKING_GROUPS },
  discord: { role: 'filesystems working group (synced)' },
  members: [
    'danieltemesgen',
    'dend',
    'jayzuccarelli',
    'kziemski',
    'localden',
    'michaelcheah',
    'olaservo',
    'sambhav',
  ],
} satisfies RoleDefinition;
