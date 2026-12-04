import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.RUBY_SDK,
  description: 'Official Ruby SDK maintainers',
  github: { team: 'ruby-sdk', parent: ROLE_IDS.SDK_MAINTAINERS },
  discord: { role: 'ruby sdk maintainers (synced)' },
  members: ['atesgoral', 'jonathanhefner', 'koic', 'topherbullock'],
} satisfies RoleDefinition;
