import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.GO_SDK,
  description: 'The Go SDK Team',
  github: { team: 'go-sdk', parent: ROLE_IDS.SDK_MAINTAINERS },
  discord: { role: 'go sdk maintainers (synced)' },
  members: [
    'dend',
    'dsp',
    'findleyr',
    'guglielmo-san',
    'herczyn',
    'jba',
    'localden',
    'maciej-kisiel',
    'nahapetyan-serob',
    'yarolegovich',
  ],
} satisfies RoleDefinition;
