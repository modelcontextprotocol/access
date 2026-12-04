import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.INFRASTRUCTURE_WG,
  description: 'Infrastructure Working Group',
  github: { team: 'infrastructure-wg', parent: ROLE_IDS.WORKING_GROUPS },
  discord: { role: 'infrastructure working group (synced)' },
  members: ['dend', 'dsp', 'dsp-ant', 'localden', 'sambhav'],
} satisfies RoleDefinition;
