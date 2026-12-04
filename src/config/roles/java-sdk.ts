import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.JAVA_SDK,
  description: 'Official Java SDK maintainers',
  github: { team: 'java-sdk', parent: ROLE_IDS.SDK_MAINTAINERS },
  discord: { role: 'java sdk maintainers (synced)' },
  members: ['chemicl', 'kehrlann', 'markpollack', 'tzolov'],
} satisfies RoleDefinition;
