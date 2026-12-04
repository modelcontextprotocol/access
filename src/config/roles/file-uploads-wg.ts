import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.FILE_UPLOADS_WG,
  description: 'File Uploads Working Group',
  github: { team: 'file-uploads-wg', parent: ROLE_IDS.WORKING_GROUPS },
  discord: { role: 'file uploads working group (synced)' },
  members: [
    'caseychow-oai',
    'dend',
    'kevklam',
    'localden',
    'nickcoai',
    'ochafik',
    'tsarlandie-oai',
  ],
} satisfies RoleDefinition;
