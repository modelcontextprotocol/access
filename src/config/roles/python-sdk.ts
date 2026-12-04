import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.PYTHON_SDK,
  description: 'Official Python SDK maintainers',
  github: { team: 'python-sdk', parent: ROLE_IDS.SDK_MAINTAINERS },
  discord: { role: 'python sdk maintainers (synced)' },
  members: [
    'dend',
    'dsp',
    'felixweinberger',
    'kludex',
    'localden',
    'maxisbey',
    'ochafik',
    'pcarleton',
  ],
} satisfies RoleDefinition;
