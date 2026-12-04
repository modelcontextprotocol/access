import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.APPEALS,
  description: 'Code of Conduct ban appeals inbox',
  google: { group: 'appeals', isEmailGroup: true },
  // Google only
  members: [
    'cliffhall',
    'dend',
    'dsp-ant',
    'evalstate',
    'jonathanhefner',
    'localden',
    'olaservo',
    'pederhp',
    'tadasant',
  ],
} satisfies RoleDefinition;
