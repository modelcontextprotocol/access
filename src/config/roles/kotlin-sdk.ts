import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.KOTLIN_SDK,
  description: 'Official Kotlin SDK maintainers',
  github: { team: 'kotlin-sdk', parent: ROLE_IDS.SDK_MAINTAINERS },
  discord: { role: 'kotlin sdk maintainers (synced)' },
  members: ['devcrocod', 'e5l', 'ignatov', 'ololoshechkin', 'sdubov', 'tiginamaria'],
} satisfies RoleDefinition;
