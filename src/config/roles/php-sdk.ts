import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.PHP_SDK,
  description: 'Official PHP SDK maintainers',
  github: { team: 'php-sdk', parent: ROLE_IDS.SDK_MAINTAINERS },
  discord: { role: 'php sdk maintainers (synced)' },
  members: [
    'chr-hertel',
    'codewithkyrian',
    'dend',
    'dsp',
    'fabpot',
    'localden',
    'nicolas-grekas',
    'nyholm',
    'soyuka',
    'symfony-splitter',
  ],
} satisfies RoleDefinition;
