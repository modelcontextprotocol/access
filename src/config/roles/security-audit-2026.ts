import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.SECURITY_AUDIT_2026,
  description: 'External auditors from OSTIF and X41 D-Sec for the 2026 security audit',
  discord: { role: 'security audit 2026 (synced)' },
  // Discord only - external auditors get no GitHub team, Google group or repo access,
  // and this role must not imply any other role
  members: ['jona-moss', 'michael-rodler', 'tom-welter'],
} satisfies RoleDefinition;
