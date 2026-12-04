import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.RUST_SDK,
  description: 'Official Rust SDK maintainers',
  github: { team: 'rust-sdk', parent: ROLE_IDS.SDK_MAINTAINERS },
  discord: { role: 'rust sdk maintainers (synced)' },
  members: [
    'alexhancock',
    'baxen',
    'connor4312',
    'daleseo',
    'gocamille',
    'jamadeo',
    'jokemanfire',
    'tsarlandie-oai',
  ],
} satisfies RoleDefinition;
