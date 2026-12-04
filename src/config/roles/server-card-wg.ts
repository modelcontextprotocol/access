import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.SERVER_CARD_WG,
  description: 'Server Card Working Group',
  github: { team: 'server-card-wg', parent: ROLE_IDS.WORKING_GROUPS },
  discord: { role: 'server card working group (synced)' },
  members: ['dsp-ant', 'sammorrowdrums', 'tadasant'],
} satisfies RoleDefinition;
