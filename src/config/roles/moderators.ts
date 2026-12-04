import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.MODERATORS,
  description: 'Community moderators',
  github: { team: 'moderators', parent: ROLE_IDS.STEERING_COMMITTEE },
  discord: { role: 'community moderators (synced)' },
  google: { group: 'moderators' },
  provisionUser: true,
  members: [
    'cliffhall',
    'dend',
    'dsp',
    'dsp-ant',
    'evalstate',
    'jonathanhefner',
    'localden',
    'olaservo',
    'pcarleton',
    'pederhp',
    'tadasant',
  ],
} satisfies RoleDefinition;
