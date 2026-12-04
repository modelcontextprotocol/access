import { ROLE_IDS } from '../roleIds';
import type { RoleDefinition } from '../roles';

export default {
  id: ROLE_IDS.SECURITY_MANAGERS,
  description: 'Organization security managers (security_manager org role via orgRoles.ts)',
  github: { team: 'security-managers' },
  // security@ is a contact address, mainly for security tooling. Vulnerability reports go
  // through GitHub Security Advisories.
  google: { group: 'security', isEmailGroup: true },
  // GitHub team grants org-wide visibility into security alerts and draft advisories
  members: ['dend', 'dsp', 'dsp-ant', 'jenn-newton', 'localden', 'maxisbey'],
} satisfies RoleDefinition;
