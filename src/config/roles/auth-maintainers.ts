import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.AUTH_MAINTAINERS,
  description: 'Auth Maintainers',
  github: { team: 'auth-maintainers', parent: ROLE_IDS.WORKING_GROUPS },
  // See AUTH_IG for Discord role
  members: ['aaronpk', 'd-mcadams', 'dend', 'dsp', 'dsp-ant', 'localden', 'pcarleton'],
} satisfies RoleDefinition;
