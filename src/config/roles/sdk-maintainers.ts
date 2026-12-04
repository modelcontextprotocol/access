import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.SDK_MAINTAINERS,
  description: 'Authors and maintainers of official MCP SDKs',
  github: { team: 'sdk-maintainers', parent: ROLE_IDS.STEERING_COMMITTEE },
  discord: { role: 'sdk maintainers (synced)' },
  discordImplies: [ROLE_IDS.MAINTAINERS], // SDK maintainers are also general maintainers
  // Covers all SDK teams via github.parent (e.g. python-sdk, rust-sdk)
  provisionUser: true,
  members: ['dsp-ant', 'kludex'],
} satisfies RoleDefinition;
