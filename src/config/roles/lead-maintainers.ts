import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.LEAD_MAINTAINERS,
  description: 'Lead core maintainers',
  github: { team: 'lead-maintainers', parent: ROLE_IDS.STEERING_COMMITTEE },
  discord: { role: 'lead maintainers (synced)' },
  google: { group: 'lead-maintainers' },
  provisionUser: true,
  members: ['dend', 'dsp', 'dsp-ant', 'jspahrsummers', 'localden'],
} satisfies RoleDefinition;
