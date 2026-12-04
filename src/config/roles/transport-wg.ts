import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.TRANSPORT_WG,
  description: 'Transport Working Group',
  github: { team: 'transport-wg', parent: ROLE_IDS.WORKING_GROUPS },
  discord: { role: 'transports working group (synced)' },
  members: [
    'caitiem20',
    'dend',
    'dsp',
    'evalstate',
    'jonathanhefner',
    'kurtisvg',
    'localden',
    'markdroth',
    'pja-ant',
    'poita',
  ],
} satisfies RoleDefinition;
