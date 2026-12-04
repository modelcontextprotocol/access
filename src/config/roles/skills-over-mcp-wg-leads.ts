import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.SKILLS_OVER_MCP_WG_LEADS,
  description: 'Skills Over MCP Working Group leads',
  github: { team: 'skills-over-mcp-wg-leads', parent: ROLE_IDS.SKILLS_OVER_MCP_WG },
  members: ['olaservo', 'pja-ant', 'poita', 'sambhav'],
} satisfies RoleDefinition;
