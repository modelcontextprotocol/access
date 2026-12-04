import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.FILESYSTEMS_WG_LEADS,
  description: 'Filesystems Working Group leads',
  github: { team: 'filesystems-wg-leads', parent: ROLE_IDS.FILESYSTEMS_WG },
  members: ['danieltemesgen', 'olaservo', 'sambhav'],
} satisfies RoleDefinition;
