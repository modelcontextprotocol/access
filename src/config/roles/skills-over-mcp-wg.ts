import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.SKILLS_OVER_MCP_WG,
  description: 'Skills Over MCP Working Group',
  github: { team: 'skills-over-mcp-wg', parent: ROLE_IDS.WORKING_GROUPS },
  discord: { role: 'skills over mcp working group (synced)' },
  members: [
    'aditya-scio',
    'cliffhall',
    'erain',
    'jaormx',
    'kaxil',
    'keithagroves',
    'olaservo',
    'pederhp',
    'pja-ant',
    'poita',
    'rdimitrov',
    'sambhav',
    'sammorrowdrums',
    'sunishsheth2009',
    'tobi-oye',
  ],
} satisfies RoleDefinition;
