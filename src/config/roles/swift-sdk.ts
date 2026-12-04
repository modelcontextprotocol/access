import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.SWIFT_SDK,
  description: 'Official Swift SDK maintainers',
  github: { team: 'swift-sdk', parent: ROLE_IDS.SDK_MAINTAINERS },
  discord: { role: 'swift sdk maintainers (synced)' },
  members: ['akhilcb', 'andreyvelich', 'canarik', 'jeanmatthieu', 'varun06'],
} satisfies RoleDefinition;
