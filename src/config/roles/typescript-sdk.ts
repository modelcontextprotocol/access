import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.TYPESCRIPT_SDK,
  description: 'Official TypeScript SDK',
  github: { team: 'typescript-sdk', parent: ROLE_IDS.SDK_MAINTAINERS },
  discord: { role: 'typescript sdk maintainers (synced)' },
  members: [
    'dend',
    'dsp',
    'felixweinberger',
    'kkonstantinov',
    'localden',
    'mattzcarey',
    'ochafik',
    'pcarleton',
  ],
} satisfies RoleDefinition;
