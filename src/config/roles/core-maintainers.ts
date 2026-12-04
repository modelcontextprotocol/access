import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.CORE_MAINTAINERS,
  description: 'Core maintainers',
  github: { team: 'core-maintainers', parent: ROLE_IDS.STEERING_COMMITTEE },
  discord: { role: 'core maintainers (synced)' },
  google: { group: 'core-maintainers' },
  provisionUser: true,
  members: [
    'caitiem20',
    'clareliguori',
    'dend',
    'dsp',
    'dsp-ant',
    'jspahrsummers',
    'kurtisvg',
    'localden',
    'nickcoai',
    'pcarleton',
    'pja-ant',
    'poita',
  ],
} satisfies RoleDefinition;
