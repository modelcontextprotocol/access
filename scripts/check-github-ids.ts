/**
 * Live check (needs `gh` auth): each recorded numeric githubUserId
 * resolves to their configured GitHub login, so a typo can't map someone else's
 * GitHub account to a Workspace mailbox.
 */
import { execFileSync } from 'node:child_process';
import { MEMBERS } from '../src/config/users';

let failed = false;
for (const m of MEMBERS) {
  if (m.githubUserId === undefined) continue;
  const login = execFileSync('gh', ['api', `/user/${m.githubUserId}`, '--jq', '.login'], {
    encoding: 'utf8',
  }).trim();
  if (login.toLowerCase() !== m.github?.toLowerCase()) {
    console.error(`ERROR: GitHub user ID ${m.githubUserId} resolves to ${login}, not ${m.github}`);
    failed = true;
  }
}
if (failed) process.exit(1);
console.log('All recorded GitHub IDs match their logins.');
